import {
  AIMessage,
  type BaseMessage,
  HumanMessage,
  type MessageContent,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import { tool } from '@langchain/core/tools';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import {
  Annotation,
  END,
  START,
  StateGraph,
  messagesStateReducer,
} from '@langchain/langgraph';
import { z } from 'zod';
import { formatLandSize } from '@/data/bihar-locations';
import { filterCurrentCropAlerts } from '@/lib/crop-alerts';
import { STAGE_PROGRESS_MAP } from '@/lib/crop-timeline';
import { getKrishiCheckpointer } from '@/lib/mongo-checkpointer';
import { daysBetween } from '@/lib/utils';
import type {
  AssistantSuggestedAction,
  ChatMessage,
  Crop,
  CropActivity,
  CropTimelineUpdatePayload,
  DiagnosisReport,
  FarmerProfile,
  GrowthStageId,
  Language,
  WeatherAlert,
  WeatherData,
} from '@/types/krishi';

const DEFAULT_LITE_MODEL = 'gemini-3.5-flash-lite';
const ALLOWED_LITE_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.1-flash-lite-preview',
]);

export interface AssistantContextPayload {
  uid?: string;
  crop: Crop;
  profile?: FarmerProfile;
  weather?: WeatherData;
  diagnoses?: DiagnosisReport[];
  alerts?: WeatherAlert[];
  todayIso?: string;
  language: Language;
  requestedModel?: string;
  history?: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
}

export interface AssistantStreamEvent {
  type: 'status' | 'delta' | 'answer_done' | 'final' | 'error';
  stage?: string;
  text?: string;
  error?: string;
  payload?: {
    content: string;
    structured?: ChatMessage['structured'];
    followUps: string[];
    suggestedActions: AssistantSuggestedAction[];
    timelineUpdate?: CropTimelineUpdatePayload;
    modelUsed: string;
    tokenUsage: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
    contextItemsCount: number;
  };
}

export function resolveLiteModelConfig(requestedModel?: string): {
  apiKey: string;
  model: string;
} {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is missing in environment variables. Add GEMINI_API_KEY to .env.local.'
    );
  }

  const envModel = (process.env.GEMINI_MODEL || DEFAULT_LITE_MODEL).trim();
  const model =
    requestedModel && ALLOWED_LITE_MODELS.has(requestedModel.trim())
      ? requestedModel.trim()
      : envModel || DEFAULT_LITE_MODEL;

  return { apiKey, model };
}

function createGeminiLiteModel(
  apiKey: string,
  model: string,
  opts?: { temperature?: number; maxOutputTokens?: number; streaming?: boolean }
): ChatGoogleGenerativeAI {
  const isGemini35 = model.startsWith('gemini-3.5');
  return new ChatGoogleGenerativeAI({
    apiKey,
    model,
    temperature: opts?.temperature ?? 0.35,
    maxOutputTokens: opts?.maxOutputTokens ?? 1100,
    streaming: opts?.streaming ?? true,
    streamUsage: true,
    ...(isGemini35 ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
  });
}

function extractMessageText(content: MessageContent): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((part) => {
      if (typeof part === 'string') return part;
      if (part && typeof part === 'object' && 'type' in part && part.type === 'text' && 'text' in part) {
        return typeof part.text === 'string' ? part.text : '';
      }
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

/**
 * Strips inline base64 images from older historical turns so the Lite model
 * does not re-ingest large image payloads on every follow-up turn.
 */
function sanitizeMessagesForModelWindow(messages: BaseMessage[], windowSize = 10): BaseMessage[] {
  let startIdx = Math.max(0, messages.length - windowSize);

  // Gemini requires conversation contents to begin with a user (HumanMessage) turn
  while (startIdx > 0 && !(messages[startIdx] instanceof HumanMessage)) {
    startIdx -= 1;
  }
  while (startIdx < messages.length && !(messages[startIdx] instanceof HumanMessage)) {
    startIdx += 1;
  }

  const sliced = messages.slice(startIdx);
  const lastHumanIdx = (() => {
    for (let i = sliced.length - 1; i >= 0; i -= 1) {
      if (sliced[i] instanceof HumanMessage) return i;
    }
    return -1;
  })();

  return sliced.map((msg, idx) => {
    if (msg instanceof HumanMessage && Array.isArray(msg.content) && idx !== lastHumanIdx) {
      const textOnly = extractMessageText(msg.content);
      return new HumanMessage({
        content: textOnly ? `${textOnly}\n[Earlier crop photo attached]` : '[Earlier crop photo attached]',
        id: msg.id,
      });
    }
    return msg;
  });
}

function buildAgronomicContextBrief(input: {
  crop: Crop;
  profile?: FarmerProfile;
  weather?: WeatherData;
  diagnoses: DiagnosisReport[];
  alerts: WeatherAlert[];
  todayIso: string;
}): { brief: string; itemsCount: number } {
  const { crop, profile, weather, diagnoses, alerts, todayIso } = input;
  const daysSinceSowing = daysBetween(crop.sowingDate, todayIso);
  const landLabel = formatLandSize(crop.landSize, crop.landUnit);

  const relevantDiagnoses = diagnoses
    .filter(
      (d) =>
        !d.id.startsWith('diag-demo-') &&
        (d.cropId === crop.id ||
          d.cropName.toLowerCase().includes(crop.name.toLowerCase()))
    )
    .slice(0, 3);

  // Current active alerts ONLY for this crop + farm-wide Open-Meteo alerts (sorted high -> medium -> low)
  const currentCropAlerts = filterCurrentCropAlerts(alerts, crop).slice(0, 6);

  const recentActivities = crop.activities.slice(0, 5);
  const openRecommendations = crop.recommendations.filter((r) => !r.completed).slice(0, 4);

  const stageSummary = (crop.stages ?? [])
    .map((s) => `${s.name} [${s.status}, est. ${s.estimatedDate}]`)
    .join(' -> ');

  const lines: string[] = [
    `Reference Date: ${todayIso}`,
    profile
      ? `Farmer: ${profile.name} | Location: ${profile.village}, ${profile.block}, ${profile.district}, ${profile.state} | Total Farm: ${profile.totalLand} ${profile.preferredUnit}`
      : `Location: ${crop.location.village}, ${crop.location.block}, ${crop.location.district}, ${crop.location.state}`,
    '',
    '### ACTIVE CROP PROFILE & GROWTH TIMELINE',
    `- Crop: ${crop.name} (${crop.nameHi}) | Variety: ${crop.variety} | Season: ${crop.season}`,
    `- Field: ${crop.fieldName} | Area: ${landLabel} | Cultivation: ${crop.cultivationMethod}${crop.previousCrop ? ` | Previous Crop: ${crop.previousCrop}` : ''}`,
    ...(typeof crop.location.latitude === 'number' && typeof crop.location.longitude === 'number'
      ? [
          `- Pinned Field Location: ${crop.location.pinnedLabel ? `${crop.location.pinnedLabel} · ` : ''}${crop.location.latitude.toFixed(4)}°N, ${crop.location.longitude.toFixed(4)}°E (${crop.location.village}, ${crop.location.district})`,
        ]
      : [
          `- Field Location: ${crop.location.village}, ${crop.location.block}, ${crop.location.district}, ${crop.location.state}`,
        ]),
    `- Timeline: Sown ${crop.sowingDate} (Day ${daysSinceSowing}) | Est. Harvest: ${crop.estimatedHarvestDate}`,
    `- Current Stage & Health: ${crop.currentStageName} (id: ${crop.currentStageId}, ${crop.lifecycleProgress}% lifecycle) | Health: ${crop.healthStatus} | Next Priority: ${crop.nextActivity}`,
    ...(stageSummary ? [`- Full Growth Timeline: ${stageSummary}`] : []),
    '',
    '### SOIL, WATER & NUTRITION',
    `- Soil: ${crop.location.soilType} (pH: ${crop.location.soilPh}) | Drainage: ${crop.location.drainage} | Flood Risk: ${crop.location.floodSusceptibility}`,
    `- Irrigation: ${crop.conditions.irrigationSource} (${crop.conditions.irrigationMethod}, water availability: ${crop.conditions.waterAvailability})`,
    `- Moisture: ${crop.management.irrigation.soilMoisturePercent}% (${crop.management.irrigation.soilMoistureStatus}) | Last Irrigation: ${crop.management.irrigation.lastIrrigation} | Next Recommended: ${crop.management.irrigation.nextRecommended}`,
    `- Fertilizers Applied: ${crop.conditions.fertilizersApplied.join(', ')} (Last: ${crop.conditions.lastFertilizerDate})`,
    `- Upcoming Nutrition: ${crop.management.fertilizer.upcomingApplication} (${crop.management.fertilizer.upcomingDate}) | NPK Guide: ${crop.management.fertilizer.npkRecommendation}`,
    `- Farming Preference: ${crop.conditions.farmingPreference} | Current Crop Condition: ${crop.conditions.cropCondition} | Existing Symptoms: ${crop.conditions.existingSymptoms}`,
    `- Pest/Disease Watch: ${crop.management.pestDisease.statusText} | Risks: ${crop.management.pestDisease.potentialRisks.join('; ')}`,
  ];

  if (weather) {
    const coordStr = weather.coordinates
      ? ` (${weather.coordinates.latitude.toFixed(4)}°N, ${weather.coordinates.longitude.toFixed(4)}°E)`
      : '';
    lines.push(
      '',
      '### LOCAL WEATHER & 5-DAY OUTLOOK (OPEN-METEO)',
      `- Current (${weather.locationLabel}${coordStr}): ${weather.currentTemp}°C (feels ${weather.feelsLike}°C), ${weather.condition}, Humidity ${weather.humidity}%, Rain Prob ${weather.rainProbability}%${typeof weather.precipitationMm === 'number' ? ` (${weather.precipitationMm} mm)` : ''}, Wind ${weather.windSpeed} km/h`,
      ...(typeof weather.soilMoistureTopPercent === 'number' ||
      typeof weather.evapotranspirationMm === 'number'
        ? [
            `- Soil & ET₀ Telemetry: Topsoil Moisture (0-7 cm) ${weather.soilMoistureTopPercent ?? 'N/A'}%${typeof weather.soilMoistureRaw === 'number' ? ` (${weather.soilMoistureRaw} m³/m³)` : ''}, Soil Temp ${weather.soilTemp ?? 'N/A'}°C, Daily ET₀ ${weather.evapotranspirationMm ?? 'N/A'} mm`,
          ]
        : []),
      `- Forecast: ${weather.forecast
        .map((f) => `${f.day} (${f.dateLabel}): ${f.condition}, ${f.highTemp}°/${f.lowTemp}°C, ${f.rainProbability}% rain${f.precipitationMm ? ` (${f.precipitationMm}mm)` : ''}`)
        .join(' | ')}`
    );
  }

  if (currentCropAlerts.length > 0) {
    lines.push(
      '',
      '### CURRENT ACTIVE ALERTS (FOR THIS CROP & LOCAL WEATHER ONLY)',
      ...currentCropAlerts.map(
        (a) =>
          `- [${a.priority.toUpperCase()} PRIORITY${a.dueBadge ? ` | ${a.dueBadge}` : ''}] ${a.title} (${a.expectedDateTime}): ${a.explanation} -> Suggested: ${a.suggestedAction}`
      )
    );
  }

  if (openRecommendations.length > 0) {
    lines.push(
      '',
      '### PENDING CROP RECOMMENDATIONS',
      ...openRecommendations.map((r) => `- [${r.priority}] ${r.title} (${r.timing}): ${r.reason}`)
    );
  }

  if (recentActivities.length > 0) {
    lines.push(
      '',
      '### RECENT FIELD ACTIVITIES',
      ...recentActivities.map((a) => `- ${a.date} [${a.type}]: ${a.title} — ${a.description}`)
    );
  }

  if (relevantDiagnoses.length > 0) {
    lines.push(
      '',
      '### RECENT GEMINI VISION DIAGNOSES FOR THIS CROP',
      ...relevantDiagnoses.map(
        (d) =>
          `- ${d.createdAt}: ${d.suspectedDisease} (${d.severity} severity, ${d.confidencePercent}% confidence). Symptoms: ${d.identifiedSymptoms.slice(0, 2).join('; ')}. Follow-up: ${d.followUpDate}`
      )
    );
  }

  const itemsCount =
    4 +
    (weather ? 1 : 0) +
    currentCropAlerts.length +
    recentActivities.length +
    relevantDiagnoses.length;

  return { brief: lines.join('\n'), itemsCount };
}

const AdvisoryMetaSchema = z.object({
  summary: z
    .string()
    .describe('One concise headline takeaway (under 14 words), or empty string if a casual greeting.'),
  actions: z
    .array(z.string())
    .max(3)
    .describe('Up to 3 short, concrete next steps for the farmer.'),
  caution: z
    .string()
    .optional()
    .describe('Short weather, waterlogging, or spray safety warning if applicable.'),
  followUps: z
    .array(z.string())
    .min(2)
    .max(3)
    .describe('2 or 3 natural, short follow-up questions the farmer could ask next.'),
});

const CropAdvisorState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  conversationSummary: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  contextBrief: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  contextItemsCount: Annotation<number>({
    reducer: (_, next) => next,
    default: () => 0,
  }),
  cropSnapshot: Annotation<Crop | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
  diagnosesSnapshot: Annotation<DiagnosisReport[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  todayIso: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '2026-12-05',
  }),
  language: Annotation<Language>({
    reducer: (_, next) => next,
    default: () => 'en',
  }),
  modelName: Annotation<string>({
    reducer: (_, next) => next,
    default: () => DEFAULT_LITE_MODEL,
  }),
  apiKey: Annotation<string>({
    reducer: (_, next) => next,
    default: () => '',
  }),
  suggestedActions: Annotation<AssistantSuggestedAction[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  timelineUpdate: Annotation<CropTimelineUpdatePayload | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
  structured: Annotation<ChatMessage['structured'] | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
  followUps: Annotation<string[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  tokenUsage: Annotation<ChatMessage['tokenUsage']>({
    reducer: (_, next) => next,
    default: () => ({ inputTokens: 0, outputTokens: 0, totalTokens: 0 }),
  }),
});

function buildToolsForState(state: typeof CropAdvisorState.State) {
  const proposeActivityTool = tool(
    async (args) => {
      return JSON.stringify({
        proposed: true,
        type: 'activity',
        ...args,
      });
    },
    {
      name: 'propose_crop_activity',
      description:
        'Propose logging a completed farming activity into the crop timeline when the farmer says they just irrigated, fertilized, sprayed, or observed something in the field.',
      schema: z.object({
        activityType: z.enum(['irrigation', 'fertilizer', 'pesticide', 'observation', 'task']),
        title: z.string().describe('Short activity log title'),
        description: z.string().describe('One sentence description of what was done or observed'),
        date: z.string().describe('YYYY-MM-DD date'),
        notes: z.string().optional(),
      }),
    }
  );

  const inspectDetailsTool = tool(
    async ({ scope }) => {
      const crop = state.cropSnapshot;
      if (!crop) return 'No detailed crop record available.';

      if (scope === 'stages') {
        return JSON.stringify({
          stages: crop.stages.map((s) => ({
            name: s.name,
            status: s.status,
            estimatedDate: s.estimatedDate,
            tip: s.tip,
          })),
          harvestPrep: crop.management.harvestPrep,
        });
      }

      if (scope === 'diagnoses') {
        const scans = state.diagnosesSnapshot
          .filter((d) => !d.id.startsWith('diag-demo-'))
          .slice(0, 4)
          .map((d) => ({
            date: d.createdAt,
            cropName: d.cropName,
            disease: d.suspectedDisease,
            severity: d.severity,
            confidence: d.confidencePercent,
            symptoms: d.identifiedSymptoms,
            immediateActions: d.immediateActions,
            treatments: d.treatmentConsiderations,
            preventive: d.preventiveMeasures,
          }));
        return JSON.stringify({ diagnoses: scans });
      }

      return JSON.stringify({
        nutrients: crop.management.fertilizer.nutrients,
        moistureHistory: crop.management.irrigation.moistureHistory,
        weatherImpact: crop.management.weatherImpact,
        recommendations: crop.recommendations,
      });
    },
    {
      name: 'inspect_crop_lifecycle_and_scans',
      description:
        'Fetch detailed crop growth stages, harvest checklist, full Gemini diagnosis report treatments, or nutrient/moisture trends when the farmer asks specifically about stages, harvest prep, or past scan treatments.',
      schema: z.object({
        scope: z.enum(['stages', 'diagnoses', 'nutrients_and_trends']),
      }),
    }
  );

  const updateTimelineTool = tool(
    async (args) => {
      const stageMeta = STAGE_PROGRESS_MAP[args.targetStageId];
      return JSON.stringify({
        updated: true,
        type: 'timeline',
        targetStageName: stageMeta?.name,
        lifecycleProgress: stageMeta?.pct,
        ...args,
      });
    },
    {
      name: 'update_crop_growth_timeline',
      description:
        'Immediately update the farmer’s Crop Growth Timeline (current stage, stage completion %, estimated harvest date, or next priority action) whenever the farmer asks to update, change, move, or mark their crop growth stage/timeline or harvest date, OR says their crop reached a new growth stage.',
      schema: z.object({
        targetStageId: z
          .enum([
            'land_preparation',
            'sowing',
            'germination',
            'vegetative',
            'flowering',
            'development',
            'maturity',
            'harvest',
          ])
          .describe('Target growth stage ID on the crop timeline'),
        stageProgressPercent: z
          .number()
          .min(5)
          .max(100)
          .optional()
          .describe('Optional completion percentage within that target stage (5 to 100)'),
        estimatedHarvestDate: z
          .string()
          .optional()
          .describe('Optional updated harvest date in YYYY-MM-DD format'),
        nextActivity: z
          .string()
          .optional()
          .describe('Optional short updated next priority field action'),
        reason: z
          .string()
          .optional()
          .describe('Short reason for this growth timeline update'),
      }),
    }
  );

  return [proposeActivityTool, updateTimelineTool, inspectDetailsTool];
}

function buildCompiledGraph() {
  const checkpointer = getKrishiCheckpointer();

  const graph = new StateGraph(CropAdvisorState)
    .addNode('prepareContext', async (state) => {
      let summary = state.conversationSummary;

      // Summarize older turns if thread grows beyond 14 messages to keep Lite model context lean
      if (state.messages.length > 14) {
        const olderMessages = state.messages.slice(0, state.messages.length - 10);
        const transcript = olderMessages
          .filter((m) => m instanceof HumanMessage || m instanceof AIMessage)
          .map((m) => `${m instanceof HumanMessage ? 'Farmer' : 'Advisor'}: ${extractMessageText(m.content).slice(0, 260)}`)
          .join('\n');

        if (transcript && state.apiKey) {
          try {
            const summarizer = createGeminiLiteModel(state.apiKey, state.modelName, {
              temperature: 0.1,
              maxOutputTokens: 220,
            });
            const sumRes = await summarizer.invoke([
              new SystemMessage(
                'Update the running concise memory summary of this farmer-advisor chat in 3-4 short bullet points. Preserve facts, crop symptoms, and advice already given.'
              ),
              new HumanMessage(
                `${summary ? `Previous Summary:\n${summary}\n\n` : ''}Recent Turns:\n${transcript}`
              ),
            ]);
            const nextSummary = extractMessageText(sumRes.content).trim();
            if (nextSummary) summary = nextSummary;
          } catch {
            // Keep prior summary on transient failure
          }
        }
      }

      return {
        conversationSummary: summary,
        suggestedActions: [],
        timelineUpdate: undefined,
        structured: undefined,
        followUps: [],
        tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      };
    })
    .addNode('agronomistAgent', async (state) => {
      const model = createGeminiLiteModel(state.apiKey, state.modelName, {
        temperature: 0.35,
        maxOutputTokens: 1100,
        streaming: true,
      });
      const tools = buildToolsForState(state);
      const boundModel = model.bindTools(tools);

      const languageInstruction =
        state.language === 'hi'
          ? 'Respond in clear, warm, farmer-friendly Hindi (Devanagari script), unless the farmer explicitly writes in English.'
          : 'Respond in clear, warm, practical English for an Indian farmer (unless the farmer asks in Hindi/Hinglish, in which case match their language).';

      const systemText = [
        'You are KrishiIQ Personal Crop Agronomist AI advising a farmer in Bihar, India.',
        'Always ground your advice directly in the farmer’s LIVE CROP CONTEXT below (mention the exact crop, variety, field, growth stage, soil moisture, current active alerts, or forecasted weather when relevant).',
        'Rules:',
        '1. If a crop photo is attached in the current message, carefully examine visible leaf/stem/fruit patterns together with the crop profile. Never claim to see symptoms that are not visible.',
        '2. Respect farmingPreference (prioritize biological/organic steps first for Organic farms; balanced IPM for Conventional/Mixed).',
        '3. Always remind the farmer to confirm exact chemical pesticide/fungicide brand dosages with their local Krishi Vigyan Kendra (KVK) or agriculture officer before spraying.',
        '4. Be concise, well-structured, and scannable: use short paragraphs, **bold highlights**, and `-` bullet points (target ~120–240 words unless asked for deep detail).',
        '5. Use tools cleanly when triggered by user intent: when the farmer tells you their crop reached a new growth stage OR asks to change/update the growth timeline, stage, or harvest date, call `update_crop_growth_timeline` right away (you already have the full timeline in context — do NOT skip `update_crop_growth_timeline`); call `propose_crop_activity` if the user reports having completed irrigation, fertilizer, spraying, or field inspection; call `inspect_crop_lifecycle_and_scans` if asked about detailed future stages checklists or past diagnosis treatments.',
        `6. Language: ${languageInstruction}`,
        state.conversationSummary
          ? `\n### EARLIER CONVERSATION MEMORY\n${state.conversationSummary}`
          : '',
        `\n### LIVE FARM & CROP CONTEXT\n${state.contextBrief}`,
      ]
        .filter(Boolean)
        .join('\n');

      const recentMessages = sanitizeMessagesForModelWindow(state.messages, 10);
      const response = await boundModel.invoke([
        new SystemMessage(systemText),
        ...recentMessages,
      ]);

      const usage = response.usage_metadata;
      const prevTokens = state.tokenUsage ?? { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

      return {
        messages: [response],
        tokenUsage: {
          inputTokens: prevTokens.inputTokens + (usage?.input_tokens ?? 0),
          outputTokens: prevTokens.outputTokens + (usage?.output_tokens ?? 0),
          totalTokens: prevTokens.totalTokens + (usage?.total_tokens ?? 0),
        },
      };
    })
    .addNode('executeTools', async (state) => {
      const lastMsg = state.messages[state.messages.length - 1];
      if (!(lastMsg instanceof AIMessage) || !lastMsg.tool_calls?.length) {
        return { messages: [] };
      }

      const tools = buildToolsForState(state);
      const toolMap = new Map<string, (typeof tools)[number]>(
        tools.map((t) => [t.name, t])
      );
      const toolMessages: ToolMessage[] = [];
      const proposed: AssistantSuggestedAction[] = [...state.suggestedActions];
      let nextTimelineUpdate = state.timelineUpdate;

      for (const tc of lastMsg.tool_calls) {
        const targetTool = toolMap.get(tc.name);
        if (!targetTool) continue;

        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const output = await (targetTool as any).invoke(tc.args);
          const outputStr = typeof output === 'string' ? output : JSON.stringify(output);
          toolMessages.push(
            new ToolMessage({
              content: outputStr,
              tool_call_id: tc.id ?? `tc-${Date.now()}`,
              name: tc.name,
            })
          );

          if (tc.name === 'update_crop_growth_timeline') {
            const args = tc.args as {
              targetStageId?: GrowthStageId;
              stageProgressPercent?: number;
              estimatedHarvestDate?: string;
              nextActivity?: string;
              reason?: string;
            };
            const targetStageId = args.targetStageId ?? state.cropSnapshot?.currentStageId;
            if (targetStageId) {
              const stageMeta = STAGE_PROGRESS_MAP[targetStageId] ?? STAGE_PROGRESS_MAP.vegetative;
              const lifecycleProgress = stageMeta.pct;
              nextTimelineUpdate = {
                targetStageId,
                targetStageName: stageMeta.name,
                lifecycleProgress,
                stageProgressPercent: args.stageProgressPercent,
                estimatedHarvestDate: args.estimatedHarvestDate,
                nextActivity: args.nextActivity,
                reason: args.reason,
              };
              proposed.push({
                id: `act-tl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                type: 'timeline',
                title: `Growth Timeline → ${stageMeta.name}`,
                description:
                  args.reason ||
                  `Stage updated to ${stageMeta.name} (${lifecycleProgress}% lifecycle${
                    args.estimatedHarvestDate ? ` · Est. harvest ${args.estimatedHarvestDate}` : ''
                  })`,
                date: args.estimatedHarvestDate || state.todayIso,
                targetStageId,
                stageProgressPercent: args.stageProgressPercent,
                estimatedHarvestDate: args.estimatedHarvestDate,
                nextActivity: args.nextActivity,
                applied: true,
              });
            }
          } else if (tc.name === 'propose_crop_activity') {
            const args = tc.args as {
              activityType?: CropActivity['type'];
              title?: string;
              description?: string;
              date?: string;
              notes?: string;
            };
            if (args.title) {
              proposed.push({
                id: `act-log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                type: 'activity',
                title: args.title,
                category: args.activityType ?? 'observation',
                date: args.date || state.todayIso,
                description: args.description || args.notes,
              });
            }
          }
        } catch (err) {
          toolMessages.push(
            new ToolMessage({
              content: `Tool error: ${err instanceof Error ? err.message : 'Unable to execute tool.'}`,
              tool_call_id: tc.id ?? `tc-${Date.now()}`,
              name: tc.name,
            })
          );
        }
      }

      return {
        messages: toolMessages,
        suggestedActions: proposed,
        timelineUpdate: nextTimelineUpdate,
      };
    })
    .addNode('extractAdvisoryMeta', async (state) => {
      const lastMsg = state.messages[state.messages.length - 1];
      const answerText = lastMsg ? extractMessageText(lastMsg.content).trim() : '';

      const fallbackFollowUps =
        state.language === 'hi'
          ? [
              'आज मुझे अपने खेत में क्या जांच करनी चाहिए?',
              'आने वाले मौसम के अनुसार खाद या सिंचाई कब करें?',
              'रोग या कीट से बचाव का सुरक्षित तरीका क्या है?',
            ]
          : [
              'What field check should I prioritize today?',
              'How should I time irrigation or fertilizer around rain?',
              'What preventive steps keep this crop healthy?',
            ];

      if (!answerText || answerText.length < 40) {
        return {
          structured: undefined,
          followUps: fallbackFollowUps,
        };
      }

      try {
        const metaModel = createGeminiLiteModel(state.apiKey, state.modelName, {
          temperature: 0.2,
          maxOutputTokens: 320,
        }).withStructuredOutput(AdvisoryMetaSchema);

        const langLabel = state.language === 'hi' ? 'Hindi (Devanagari)' : 'English';
        const meta = await metaModel.invoke([
          new SystemMessage(
            `Extract a structured takeaway card and 3 short farmer follow-up questions in ${langLabel} from the agronomist reply below. Keep every item crisp and faithful to the reply.`
          ),
          new HumanMessage(answerText.slice(0, 2400)),
        ]);

        const cleanActions = (meta.actions ?? []).map((a) => a.trim()).filter(Boolean).slice(0, 3);
        const cleanSummary = (meta.summary ?? '').trim();
        const cleanCaution = (meta.caution ?? '').trim();
        const cleanFollowUps = (meta.followUps ?? []).map((f) => f.trim()).filter(Boolean).slice(0, 3);

        const structured =
          cleanSummary || cleanActions.length > 0 || cleanCaution
            ? {
                summary: cleanSummary || undefined,
                actions: cleanActions.length > 0 ? cleanActions : undefined,
                caution: cleanCaution || undefined,
              }
            : undefined;

        return {
          structured,
          followUps: cleanFollowUps.length > 0 ? cleanFollowUps : fallbackFollowUps,
        };
      } catch {
        return {
          structured: undefined,
          followUps: fallbackFollowUps,
        };
      }
    })
    .addEdge(START, 'prepareContext')
    .addEdge('prepareContext', 'agronomistAgent')
    .addConditionalEdges('agronomistAgent', (state) => {
      const last = state.messages[state.messages.length - 1];
      if (last instanceof AIMessage && last.tool_calls && last.tool_calls.length > 0) {
        return 'executeTools';
      }
      return 'extractAdvisoryMeta';
    })
    .addEdge('executeTools', 'agronomistAgent')
    .addEdge('extractAdvisoryMeta', END);

  return graph.compile({ checkpointer });
}

const globalForGraph = globalThis as unknown as {
  _krishiCropAdvisorGraph?: ReturnType<typeof buildCompiledGraph>;
};

export function getCropAdvisorGraph() {
  if (process.env.NODE_ENV !== 'production') {
    return buildCompiledGraph();
  }
  if (!globalForGraph._krishiCropAdvisorGraph) {
    globalForGraph._krishiCropAdvisorGraph = buildCompiledGraph();
  }
  return globalForGraph._krishiCropAdvisorGraph;
}

export async function resetCropAssistantThread(threadId: string): Promise<void> {
  const checkpointer = getKrishiCheckpointer();
  await checkpointer.deleteThread(threadId);
}

export async function* streamCropAssistantTurn(params: {
  threadId: string;
  question: string;
  imageDataUrl?: string | null;
  context: AssistantContextPayload;
  signal?: AbortSignal;
}): AsyncGenerator<AssistantStreamEvent> {
  const { apiKey, model } = resolveLiteModelConfig(params.context.requestedModel);
  const graph = getCropAdvisorGraph();
  const todayIso = params.context.todayIso || new Date().toISOString().slice(0, 10);

  const { brief, itemsCount } = buildAgronomicContextBrief({
    crop: params.context.crop,
    profile: params.context.profile,
    weather: params.context.weather,
    diagnoses: params.context.diagnoses ?? [],
    alerts: params.context.alerts ?? [],
    todayIso,
  });

  yield {
    type: 'status',
    stage:
      params.context.language === 'hi'
        ? `${params.context.crop.nameHi} और मौसम संदर्भ लोड हो रहा है...`
        : `Loading ${params.context.crop.name} & weather context...`,
  };

  const configurable = { configurable: { thread_id: params.threadId } };
  const existingSnapshot = await graph.getState(configurable).catch(() => null);
  const existingMessages = (existingSnapshot?.values?.messages as BaseMessage[] | undefined) ?? [];

  const incomingMessages: BaseMessage[] = [];
  if (existingMessages.length === 0 && params.context.history?.length) {
    for (const turn of params.context.history.slice(-10)) {
      const clean = turn.content.trim();
      if (!clean) continue;
      incomingMessages.push(
        turn.role === 'assistant' ? new AIMessage(clean) : new HumanMessage(clean)
      );
    }
  }

  const cleanQuestion = params.question.trim() || 'Please examine this crop photo and advise.';
  if (params.imageDataUrl) {
    incomingMessages.push(
      new HumanMessage({
        content: [
          { type: 'text', text: cleanQuestion },
          { type: 'image_url', image_url: { url: params.imageDataUrl } },
        ],
      })
    );
  } else {
    incomingMessages.push(new HumanMessage(cleanQuestion));
  }

  const stream = await graph.stream(
    {
      messages: incomingMessages,
      contextBrief: brief,
      contextItemsCount: itemsCount,
      cropSnapshot: params.context.crop,
      diagnosesSnapshot: params.context.diagnoses ?? [],
      todayIso,
      language: params.context.language,
      modelName: model,
      apiKey,
    },
    {
      ...configurable,
      signal: params.signal,
      streamMode: ['messages', 'updates'],
    }
  );

  let accumulatedContent = '';
  let finalStructured: ChatMessage['structured'] | undefined;
  let finalFollowUps: string[] = [];
  let finalSuggestedActions: AssistantSuggestedAction[] = [];
  let finalTimelineUpdate: CropTimelineUpdatePayload | undefined;
  let finalTokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
  let answerDoneEmitted = false;

  for await (const [mode, data] of stream) {
    if (params.signal?.aborted) break;

    if (mode === 'messages') {
      const [msgChunk, metadata] = data as [BaseMessage, { langgraph_node?: string }];
      if (metadata?.langgraph_node !== 'agronomistAgent') continue;

      const textDelta = extractMessageText(msgChunk.content);
      if (textDelta) {
        accumulatedContent += textDelta;
        yield { type: 'delta', text: textDelta };
      }
    } else if (mode === 'updates') {
      const updateMap = data as Record<string, Partial<typeof CropAdvisorState.State>>;
      if (updateMap.agronomistAgent) {
        const agentUpdate = updateMap.agronomistAgent;
        if (agentUpdate.tokenUsage) {
          finalTokenUsage = agentUpdate.tokenUsage;
        }
        const lastAgentMsg = agentUpdate.messages?.[agentUpdate.messages.length - 1];
        if (lastAgentMsg instanceof AIMessage && lastAgentMsg.tool_calls?.length) {
          yield {
            type: 'status',
            stage:
              params.context.language === 'hi'
                ? 'फसल विकास चरण और कृषि टूल की जांच हो रही है...'
                : 'Updating crop timeline & checking farm tools...',
          };
        } else if (lastAgentMsg) {
          if (!accumulatedContent) {
            const fallbackText = extractMessageText(lastAgentMsg.content).trim();
            if (fallbackText) {
              accumulatedContent = fallbackText;
              yield { type: 'delta', text: fallbackText };
            }
          }
          if (!answerDoneEmitted && accumulatedContent.trim()) {
            answerDoneEmitted = true;
            yield {
              type: 'answer_done',
              payload: {
                content: accumulatedContent.trim(),
                structured: undefined,
                followUps: [],
                suggestedActions: finalSuggestedActions,
                timelineUpdate: finalTimelineUpdate,
                modelUsed: model,
                tokenUsage: finalTokenUsage,
                contextItemsCount: itemsCount,
              },
            };
          }
        }
      }

      if (updateMap.executeTools?.suggestedActions) {
        finalSuggestedActions = updateMap.executeTools.suggestedActions;
      }
      if (updateMap.executeTools?.timelineUpdate) {
        finalTimelineUpdate = updateMap.executeTools.timelineUpdate;
      }

      if (updateMap.extractAdvisoryMeta) {
        finalStructured = updateMap.extractAdvisoryMeta.structured;
        finalFollowUps = updateMap.extractAdvisoryMeta.followUps ?? [];
      }
    }
  }

  yield {
    type: 'final',
    payload: {
      content:
        accumulatedContent.trim() ||
        (params.context.language === 'hi'
          ? 'क्षमा करें, अभी उत्तर तैयार नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Sorry, I could not generate a response right now. Please try again.'),
      structured: finalStructured,
      followUps: finalFollowUps,
      suggestedActions: finalSuggestedActions,
      timelineUpdate: finalTimelineUpdate,
      modelUsed: model,
      tokenUsage: finalTokenUsage,
      contextItemsCount: itemsCount,
    },
  };
}

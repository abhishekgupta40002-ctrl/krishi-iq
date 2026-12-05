import type { DiagnosisReport, DiagnosisTokenUsage, Language } from '@/types/krishi';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export interface GeminiCropContext {
  cropId?: string;
  cropName?: string;
  variety?: string;
  fieldName?: string;
  stage?: string;
  soilType?: string;
  district?: string;
  state?: string;
  farmingPreference?: 'Organic' | 'Conventional' | 'Mixed';
  weatherSummary?: string;
}

export interface GeminiDiagnosisPayload {
  isPlantOrCrop: boolean;
  rejectionReason: string;
  isHealthy: boolean;
  detectedCropGuess: string;
  suspectedDisease: string;
  severity: 'Low' | 'Moderate' | 'High';
  confidencePercent: number;
  summaryNote: string;
  identifiedSymptoms: string[];
  alternativeCauses: string[];
  immediateActions: string[];
  treatmentConsiderations: string[];
  preventiveMeasures: string[];
  followUpDays: number;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
    promptTokensDetails?: Array<{
      modality?: string;
      tokenCount?: number;
    }>;
  };
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in environment variables. Add GEMINI_API_KEY in .env.local.'
    );
  }
  return { apiKey, model };
}

export function buildDiagnosisSystemPrompt(language: Language): string {
  const outputLanguage =
    language === 'hi'
      ? 'Hindi (clear, farmer-friendly Devanagari script) for all descriptive text fields while keeping severity strictly one of "Low", "Moderate", or "High"'
      : 'clear, practical English for Indian farmers';

  return [
    'You are KrishiIQ Agronomist AI, a senior plant pathologist and Integrated Pest Management (IPM) specialist advising farmers in India.',
    'Carefully inspect the uploaded photo together with any crop profile, location, symptom notes, and symptom duration provided by the farmer.',
    'Rules you MUST follow:',
    '1. Ground every observation strictly in what is actually visible in the image and stated in the farmer notes. Never invent unseen lesions, insects, or symptoms.',
    '2. If the image does NOT show a plant, crop, leaf, stem, root, flower, pod, fruit, grain, or field pest (for example: screenshots, people, vehicles, household objects, or completely unreadable darkness/blur), set isPlantOrCrop to false, write a polite clear explanation in rejectionReason asking for a close-up daylight crop photo, and leave the arrays empty.',
    '3. If the plant looks healthy with no clear disease, pest, or deficiency symptoms, set isPlantOrCrop to true, isHealthy to true, severity to "Low", suspectedDisease to a clear healthy status message, and offer preventive maintenance tips.',
    '4. Respect farmingPreference when provided (prioritize biological/botanical options first for Organic farms; balanced IPM for Conventional/Mixed).',
    '5. Include realistic differential causes in alternativeCauses (e.g., nutrient deficiency, waterlogging, weather stress, or visually similar pathogens).',
    '6. Keep bullet points concise, actionable, and safe. Always advise verifying chemical product labels and local dosage guidelines with a Krishi Vigyan Kendra (KVK) or agriculture officer before spraying.',
    `7. Write all user-facing strings in ${outputLanguage}.`,
  ].join('\n');
}

export const DIAGNOSIS_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isPlantOrCrop: { type: 'BOOLEAN' },
    rejectionReason: { type: 'STRING' },
    isHealthy: { type: 'BOOLEAN' },
    detectedCropGuess: { type: 'STRING' },
    suspectedDisease: { type: 'STRING' },
    severity: { type: 'STRING', enum: ['Low', 'Moderate', 'High'] },
    confidencePercent: { type: 'INTEGER' },
    summaryNote: { type: 'STRING' },
    identifiedSymptoms: { type: 'ARRAY', items: { type: 'STRING' } },
    alternativeCauses: { type: 'ARRAY', items: { type: 'STRING' } },
    immediateActions: { type: 'ARRAY', items: { type: 'STRING' } },
    treatmentConsiderations: { type: 'ARRAY', items: { type: 'STRING' } },
    preventiveMeasures: { type: 'ARRAY', items: { type: 'STRING' } },
    followUpDays: { type: 'INTEGER' },
  },
  required: [
    'isPlantOrCrop',
    'rejectionReason',
    'isHealthy',
    'detectedCropGuess',
    'suspectedDisease',
    'severity',
    'confidencePercent',
    'summaryNote',
    'identifiedSymptoms',
    'alternativeCauses',
    'immediateActions',
    'treatmentConsiderations',
    'preventiveMeasures',
    'followUpDays',
  ],
};

function extractTokenUsage(usage?: GeminiApiResponse['usageMetadata']): DiagnosisTokenUsage | undefined {
  if (!usage) return undefined;
  const imageDetail = usage.promptTokensDetails?.find((d) => d.modality === 'IMAGE');
  return {
    promptTokens: usage.promptTokenCount ?? 0,
    imageTokens: imageDetail?.tokenCount ?? 0,
    outputTokens: usage.candidatesTokenCount ?? 0,
    totalTokens: usage.totalTokenCount ?? 0,
  };
}

function cleanStringArray(arr: unknown, fallback: string[]): string[] {
  if (!Array.isArray(arr)) return fallback;
  const cleaned = arr
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned.slice(0, 6) : fallback;
}

export async function runGeminiCropDiagnosis(params: {
  base64Data: string;
  mimeType: string;
  symptomsDescription: string;
  symptomsDuration: string;
  language: Language;
  tokenMode: 'eco' | 'balanced';
  cropContext?: GeminiCropContext;
}): Promise<{
  result: GeminiDiagnosisPayload;
  modelUsed: string;
  tokenUsage?: DiagnosisTokenUsage;
}> {
  const { apiKey, model } = getGeminiConfig();

  const ctx = params.cropContext;
  const contextLines = [
    ctx?.cropName ? `Selected/Entered Crop: ${ctx.cropName}${ctx.variety ? ` (${ctx.variety})` : ''}` : 'Selected/Entered Crop: Not specified (identify crop from photo if possible)',
    ctx?.fieldName ? `Field: ${ctx.fieldName}` : null,
    ctx?.stage ? `Growth Stage: ${ctx.stage}` : null,
    ctx?.soilType ? `Soil Type: ${ctx.soilType}` : null,
    ctx?.district || ctx?.state ? `Location: ${[ctx.district, ctx.state].filter(Boolean).join(', ')}` : null,
    ctx?.weatherSummary ? `Local Open-Meteo Weather: ${ctx.weatherSummary}` : null,
    ctx?.farmingPreference ? `Farming Preference: ${ctx.farmingPreference}` : null,
    `Symptom Duration: ${params.symptomsDuration || 'Not specified'}`,
    `Farmer Symptom Notes: ${params.symptomsDescription || 'None provided — rely on visual inspection of the photo.'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const mediaResolution =
    params.tokenMode === 'eco' ? 'MEDIA_RESOLUTION_LOW' : 'MEDIA_RESOLUTION_MEDIUM';

  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildDiagnosisSystemPrompt(params.language) }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.base64Data,
              },
            },
            {
              text: `Analyze this crop photo and return the structured JSON assessment.\n\n${contextLines}`,
            },
          ],
        },
      ],
      generationConfig: {
        mediaResolution,
        responseMimeType: 'application/json',
        responseSchema: DIAGNOSIS_RESPONSE_SCHEMA,
        temperature: 0.2,
        maxOutputTokens: 1400,
      },
    }),
  });

  const payload = (await response.json().catch(() => null)) as GeminiApiResponse | null;

  if (!response.ok || payload?.error) {
    const errMsg =
      payload?.error?.message || `Gemini API returned HTTP ${response.status}.`;
    throw new Error(errMsg);
  }

  const rawText = payload?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!rawText) {
    throw new Error('Gemini returned an empty response for this photo.');
  }

  let parsed: Partial<GeminiDiagnosisPayload>;
  try {
    parsed = JSON.parse(rawText) as Partial<GeminiDiagnosisPayload>;
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Gemini response could not be parsed as structured JSON.');
    }
    parsed = JSON.parse(jsonMatch[0]) as Partial<GeminiDiagnosisPayload>;
  }

  const severity: 'Low' | 'Moderate' | 'High' =
    parsed.severity === 'High' || parsed.severity === 'Moderate' || parsed.severity === 'Low'
      ? parsed.severity
      : 'Moderate';

  const confidencePercent = Math.min(
    99,
    Math.max(10, Math.round(Number(parsed.confidencePercent) || 75))
  );
  const followUpDays = Math.min(21, Math.max(1, Math.round(Number(parsed.followUpDays) || 4)));

  const result: GeminiDiagnosisPayload = {
    isPlantOrCrop: parsed.isPlantOrCrop !== false,
    rejectionReason: (parsed.rejectionReason || '').trim(),
    isHealthy: Boolean(parsed.isHealthy),
    detectedCropGuess: (parsed.detectedCropGuess || '').trim(),
    suspectedDisease: (parsed.suspectedDisease || '').trim() || 'Visual Assessment Complete',
    severity,
    confidencePercent,
    summaryNote: (parsed.summaryNote || '').trim(),
    identifiedSymptoms: cleanStringArray(parsed.identifiedSymptoms, [
      'Visual crop traits reviewed from uploaded photo.',
    ]),
    alternativeCauses: cleanStringArray(parsed.alternativeCauses, [
      'Environmental or nutrient stress should also be ruled out in the field.',
    ]),
    immediateActions: cleanStringArray(parsed.immediateActions, [
      'Inspect nearby plants and monitor symptom progression over the next 48 hours.',
    ]),
    treatmentConsiderations: cleanStringArray(parsed.treatmentConsiderations, [
      'Verify any intervention with your local Krishi Vigyan Kendra (KVK) before spraying.',
    ]),
    preventiveMeasures: cleanStringArray(parsed.preventiveMeasures, [
      'Maintain clean field drainage and balanced soil nutrition.',
    ]),
    followUpDays,
  };

  return {
    result,
    modelUsed: model,
    tokenUsage: extractTokenUsage(payload?.usageMetadata),
  };
}

export interface DiagnosisChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function runGeminiDiagnosisFollowUp(params: {
  report: Pick<
    DiagnosisReport,
    | 'cropName'
    | 'fieldName'
    | 'suspectedDisease'
    | 'severity'
    | 'confidencePercent'
    | 'symptomsDescription'
    | 'symptomsDuration'
    | 'identifiedSymptoms'
    | 'alternativeCauses'
    | 'immediateActions'
    | 'treatmentConsiderations'
    | 'preventiveMeasures'
    | 'summaryNote'
  >;
  question: string;
  history: DiagnosisChatTurn[];
  language: Language;
}): Promise<{
  answer: string;
  modelUsed: string;
  tokenUsage?: DiagnosisTokenUsage;
}> {
  const { apiKey, model } = getGeminiConfig();

  const systemText = [
    'You are KrishiIQ Agronomist AI answering follow-up questions about an existing crop photo diagnosis.',
    'Give concise, practical, safe agronomic guidance tailored to the diagnosis report provided.',
    'Do not claim to re-examine details not present in the report; advise consulting a local Krishi Vigyan Kendra (KVK) for chemical spray dosages or field verification.',
    params.language === 'hi'
      ? 'Respond in clear, farmer-friendly Hindi (Devanagari script).'
      : 'Respond in clear, concise English.',
  ].join('\n');

  const reportContext = [
    `Crop: ${params.report.cropName}${params.report.fieldName ? ` (${params.report.fieldName})` : ''}`,
    `Diagnosis: ${params.report.suspectedDisease} | Severity: ${params.report.severity} | Confidence: ${params.report.confidencePercent}%`,
    params.report.summaryNote ? `Summary: ${params.report.summaryNote}` : null,
    `Symptoms Noted: ${params.report.symptomsDescription} (Duration: ${params.report.symptomsDuration})`,
    `Identified Visual Symptoms: ${params.report.identifiedSymptoms.join('; ')}`,
    `Alternative Causes: ${params.report.alternativeCauses.join('; ')}`,
    `Immediate Actions: ${params.report.immediateActions.join('; ')}`,
    `Treatment Considerations: ${params.report.treatmentConsiderations.join('; ')}`,
    `Preventive Measures: ${params.report.preventiveMeasures.join('; ')}`,
  ]
    .filter(Boolean)
    .join('\n');

  const contents = [
    {
      role: 'user',
      parts: [{ text: `Diagnosis Report Context:\n${reportContext}` }],
    },
    {
      role: 'model',
      parts: [{ text: 'Understood. I have the complete diagnosis context and am ready for your follow-up question.' }],
    },
    ...params.history.slice(-8).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: params.question }],
    },
  ];

  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemText }],
      },
      contents,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 700,
      },
    }),
  });

  const payload = (await response.json().catch(() => null)) as GeminiApiResponse | null;
  if (!response.ok || payload?.error) {
    throw new Error(payload?.error?.message || `Gemini API returned HTTP ${response.status}.`);
  }

  const answer = payload?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!answer) {
    throw new Error('Gemini returned an empty answer.');
  }

  return {
    answer,
    modelUsed: model,
    tokenUsage: extractTokenUsage(payload?.usageMetadata),
  };
}

'use client';

import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  Camera,
  Check,
  CloudSun,
  Cpu,
  Droplets,
  GitBranch,
  ImagePlus,
  Layers,
  MapPin,
  Mic,
  MicOff,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  RotateCcw,
  ScanLine,
  Send,
  Sparkles,
  Sprout,
  Square,
  Stethoscope,
  X,
} from 'lucide-react';
import { AIChatMessage } from '@/components/ai-chat-message';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { FieldLocationPinPicker } from '@/components/field-location-pin';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { SafeImage } from '@/components/safe-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useKrishi } from '@/context/krishi-context';
import { formatLandSize } from '@/data/bihar-locations';
import { filterCurrentCropAlerts } from '@/lib/crop-alerts';
import { applyCropTimelineUpdate, CROP_STAGE_DEFINITIONS } from '@/lib/crop-timeline';
import { resizeImageForDiagnosis } from '@/lib/image-resize';
import { deriveCropWeatherInsights } from '@/lib/open-meteo';
import { cn, createId, daysBetween, formatReadableDate, getCurrentTimeLabel } from '@/lib/utils';
import type {
  AssistantSuggestedAction,
  ChatMessage,
  CropActivity,
  CropTimelineUpdatePayload,
  GrowthStageId,
} from '@/types/krishi';

const SUGGESTED_QUESTIONS_EN = [
  'Should I irrigate my crop today?',
  'When should I apply fertilizer?',
  'Why are my crop leaves turning yellow?',
  'How will tomorrow’s weather affect my crop?',
  'What crop alerts or precautions apply now?',
  'How can I improve crop yield?',
];

const SUGGESTED_QUESTIONS_HI = [
  'क्या मुझे आज सिंचाई करनी चाहिए?',
  'खाद या यूरिया कब डालें?',
  'मेरी फसल के पत्ते पीले क्यों हो रहे हैं?',
  'कल के मौसम का फसल पर क्या असर होगा?',
  'अभी फसल के लिए क्या अलर्ट और सावधानियां हैं?',
  'बेहतर पैदावार के लिए क्या करें?',
];

const LITE_MODEL_OPTIONS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite', badge: 'Default' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite', badge: 'Fast' },
] as const;

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface StreamEventPayload {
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
    tokenUsage: ChatMessage['tokenUsage'];
    contextItemsCount: number;
  };
}

export function CropAssistantClient({
  params,
  searchParams,
}: {
  params: Promise<{ cropId: string }>;
  searchParams: Promise<{ topic?: string }>;
}) {
  const { cropId } = use(params);
  const resolvedSearch = use(searchParams);
  const {
    hydrated,
    uid,
    language,
    copy,
    profile,
    crops,
    weather,
    getWeatherForCrop,
    diagnoses,
    alerts,
    todayIso,
    chats,
    upsertChatMessage,
    refreshChatForCrop,
    markChatActionApplied,
    clearChat,
    updateCrop,
    addCropActivity,
    showToast,
  } = useKrishi();

  const [input, setInput] = useState(() =>
    resolvedSearch?.topic === 'diagnosis'
      ? 'Why are my crop leaves showing spots or yellowing? What should I do next?'
      : ''
  );
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.5-flash-lite');
  const [isSending, setIsSending] = useState(false);
  const [statusStage, setStatusStage] = useState<string | null>(null);
  const [streamingMsg, setStreamingMsg] = useState<ChatMessage | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [timelineEditorOpen, setTimelineEditorOpen] = useState(false);
  const [draftStageId, setDraftStageId] = useState<GrowthStageId>('vegetative');
  const [draftStagePct, setDraftStagePct] = useState<number>(62);
  const [draftHarvestDate, setDraftHarvestDate] = useState<string>('');
  const [draftNextActivity, setDraftNextActivity] = useState<string>('');
  const [pinEditorOpen, setPinEditorOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const crop = crops.find((c) => c.id === cropId);
  const cropWeather = useMemo(
    () => (crop ? getWeatherForCrop(crop) ?? weather : weather),
    [crop, getWeatherForCrop, weather]
  );
  const weatherInsights = useMemo(
    () => (crop && cropWeather ? deriveCropWeatherInsights(crop, cropWeather) : null),
    [crop, cropWeather]
  );
  const messages = useMemo(() => chats[cropId] ?? [], [chats, cropId]);
  const threadId = `${uid || 'guest'}__${cropId}`;

  // Current active alerts ONLY for this crop + local Open-Meteo weather (High -> Medium -> Low)
  const cropAlerts = useMemo(
    () => (crop ? filterCurrentCropAlerts(alerts, crop) : []),
    [alerts, crop]
  );

  useEffect(() => {
    if (hydrated && uid && cropId) {
      void refreshChatForCrop(cropId);
    }
  }, [cropId, hydrated, refreshChatForCrop, uid]);

  const cropDiagnoses = useMemo(
    () =>
      diagnoses.filter(
        (d) =>
          !d.id.startsWith('diag-demo-') &&
          (d.cropId === cropId ||
            (crop ? d.cropName.toLowerCase().includes(crop.name.toLowerCase()) : false))
      ),
    [crop, cropId, diagnoses]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending, statusStage, streamingMsg?.content]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  const sendQuestion = useCallback(
    async (questionText: string, imageToSend?: string | null) => {
      if (!crop || isSending) return;
      const cleanText = questionText.trim();
      if (!cleanText && !imageToSend) return;

      const timestamp = getCurrentTimeLabel();
      const userMsg: ChatMessage = {
        id: createId('user'),
        role: 'user',
        content:
          cleanText ||
          (language === 'hi'
            ? 'कृपया मेरी फसल की इस फोटो की जांच करें।'
            : 'Please review this photo of my crop.'),
        timestamp,
        imageUrl: imageToSend ?? undefined,
      };

      const priorHistory = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      upsertChatMessage(crop.id, userMsg);
      setInput('');
      setAttachedImage(null);
      setChatError(null);
      setIsSending(true);
      setStatusStage(
        language === 'hi'
          ? 'LangGraph और Gemini Flash Lite से जुड़ रहे हैं...'
          : 'Connecting to LangGraph & Gemini Flash Lite...'
      );

      const streamId = createId('ai');
      const replyTimestamp = getCurrentTimeLabel();
      let streamedText = '';
      let draftSaved = false;
      let finalSaved = false;
      let timelineApplied = false;

      const applyTimelineIfNeeded = (tl?: CropTimelineUpdatePayload) => {
        if (!tl || timelineApplied) return;
        timelineApplied = true;
        const patch = applyCropTimelineUpdate(crop, {
          targetStageId: tl.targetStageId,
          stageProgressPercent: tl.stageProgressPercent,
          estimatedHarvestDate: tl.estimatedHarvestDate,
          nextActivity: tl.nextActivity,
          reason: tl.reason,
          todayIso,
          source: 'ai',
        });
        updateCrop(crop.id, patch);
        showToast(
          'Crop growth timeline updated',
          `${crop.name} updated to ${tl.targetStageName} (${tl.lifecycleProgress}% lifecycle).`
        );
      };

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch('/api/assistant/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            threadId,
            uid: uid ?? undefined,
            question: userMsg.content,
            imageDataUrl: imageToSend ?? null,
            userMessage: userMsg,
            assistantMessageId: streamId,
            assistantTimestamp: replyTimestamp,
            crop,
            profile,
            weather: cropWeather ?? undefined,
            diagnoses: cropDiagnoses,
            alerts: cropAlerts,
            todayIso,
            language,
            requestedModel: selectedModel,
            history: priorHistory,
          }),
        });

        if (!res.ok || !res.body) {
          const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errPayload.error || `Assistant request failed (HTTP ${res.status}).`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        const processFrame = (frame: string) => {
          const lines = frame.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const rawJson = line.slice(6).trim();
            if (!rawJson) continue;

            let event: StreamEventPayload;
            try {
              event = JSON.parse(rawJson) as StreamEventPayload;
            } catch {
              continue;
            }

            if (event.type === 'status' && event.stage) {
              setStatusStage(event.stage);
            } else if (event.type === 'delta' && event.text) {
              setStatusStage(null);
              streamedText += event.text;
              setStreamingMsg({
                id: streamId,
                role: 'assistant',
                content: `${streamedText} ▍`,
                timestamp: replyTimestamp,
                modelUsed: selectedModel,
              });
            } else if (event.type === 'answer_done' && event.payload) {
              draftSaved = true;
              setStreamingMsg(null);
              setStatusStage(
                language === 'hi'
                  ? 'मुख्य सारांश और सुझाव तैयार हो रहे हैं...'
                  : 'Saving response & organizing follow-ups...'
              );
              upsertChatMessage(crop.id, {
                id: streamId,
                role: 'assistant',
                content: event.payload.content,
                timestamp: replyTimestamp,
                suggestedActions: event.payload.suggestedActions,
                modelUsed: event.payload.modelUsed,
                tokenUsage: event.payload.tokenUsage,
              });
              applyTimelineIfNeeded(event.payload.timelineUpdate);
            } else if (event.type === 'final' && event.payload) {
              finalSaved = true;
              setStreamingMsg(null);
              setStatusStage(null);
              upsertChatMessage(crop.id, {
                id: streamId,
                role: 'assistant',
                content: event.payload.content,
                timestamp: replyTimestamp,
                structured: event.payload.structured,
                followUps: event.payload.followUps,
                suggestedActions: event.payload.suggestedActions,
                modelUsed: event.payload.modelUsed,
                tokenUsage: event.payload.tokenUsage,
              });
              applyTimelineIfNeeded(event.payload.timelineUpdate);
            } else if (event.type === 'error') {
              throw new Error(event.error || 'Gemini Flash Lite stream error.');
            }
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            processFrame(frame);
          }
        }

        const trailing = buffer + decoder.decode();
        if (trailing.trim()) {
          processFrame(trailing);
        }

        if (!finalSaved && !draftSaved && streamedText.trim()) {
          upsertChatMessage(crop.id, {
            id: streamId,
            role: 'assistant',
            content: streamedText.trim(),
            timestamp: replyTimestamp,
            modelUsed: selectedModel,
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          if (!finalSaved && !draftSaved && streamedText.trim()) {
            upsertChatMessage(crop.id, {
              id: streamId,
              role: 'assistant',
              content: streamedText.trim(),
              timestamp: replyTimestamp,
              modelUsed: selectedModel,
            });
          }
          return;
        }

        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach Google Gemini right now. Please try again.';
        setChatError(msg);
        showToast('Assistant error', msg, 'warning');
      } finally {
        setStreamingMsg(null);
        setStatusStage(null);
        setIsSending(false);
        abortControllerRef.current = null;
      }
    },
    [
      crop,
      cropAlerts,
      cropDiagnoses,
      cropWeather,
      isSending,
      language,
      messages,
      profile,
      selectedModel,
      showToast,
      threadId,
      todayIso,
      uid,
      updateCrop,
      upsertChatMessage,
    ]
  );

  const openTimelineEditor = useCallback(() => {
    if (!crop) return;
    const currentStage = crop.stages?.find((s) => s.status === 'current');
    setDraftStageId(crop.currentStageId);
    setDraftStagePct(currentStage?.progressPercent ?? 62);
    setDraftHarvestDate(crop.estimatedHarvestDate);
    setDraftNextActivity(crop.nextActivity);
    setTimelineEditorOpen(true);
    setContextOpen(true);
  }, [crop]);

  const handleManualTimelineSave = useCallback(() => {
    if (!crop) return;
    const patch = applyCropTimelineUpdate(crop, {
      targetStageId: draftStageId,
      stageProgressPercent: draftStagePct,
      estimatedHarvestDate: draftHarvestDate,
      nextActivity: draftNextActivity,
      todayIso,
      source: 'manual',
    });
    updateCrop(crop.id, patch);
    setTimelineEditorOpen(false);
    showToast(
      'Crop timeline updated',
      `${crop.name} moved to ${patch.currentStageName} (${patch.lifecycleProgress}% lifecycle).`
    );
  }, [
    crop,
    draftHarvestDate,
    draftNextActivity,
    draftStageId,
    draftStagePct,
    showToast,
    todayIso,
    updateCrop,
  ]);

  const handleApplyAction = useCallback(
    (messageId: string, action: AssistantSuggestedAction) => {
      if (!crop || action.applied) return;

      if (action.type === 'timeline' && action.targetStageId) {
        const patch = applyCropTimelineUpdate(crop, {
          targetStageId: action.targetStageId,
          stageProgressPercent: action.stageProgressPercent,
          estimatedHarvestDate: action.estimatedHarvestDate,
          nextActivity: action.nextActivity,
          reason: action.description,
          todayIso,
          source: 'ai',
        });
        updateCrop(crop.id, patch);
        showToast(
          'Timeline updated',
          `Updated ${crop.name} stage to ${patch.currentStageName}.`
        );
        markChatActionApplied(crop.id, messageId, action.id);
        return;
      }

      addCropActivity(crop.id, {
        type: (action.category as CropActivity['type']) || 'observation',
        title: action.title,
        description: action.description || action.title,
        date: action.date || todayIso,
        time: getCurrentTimeLabel(),
      });
      showToast('Activity logged', `Added "${action.title}" to ${crop.name} timeline.`);

      markChatActionApplied(crop.id, messageId, action.id);
    },
    [addCropActivity, crop, markChatActionApplied, showToast, todayIso, updateCrop]
  );

  const handleResetChat = useCallback(async () => {
    if (!crop) return;
    stopGeneration();
    clearChat(crop.id);
    setChatError(null);
    setStreamingMsg(null);
    setStatusStage(null);
    try {
      const qs = new URLSearchParams({ threadId });
      if (uid) qs.set('uid', uid);
      qs.set('cropId', crop.id);
      await fetch(`/api/assistant/chat?${qs.toString()}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore network errors when clearing server memory checkpoint
    }
    showToast('Chat reset cleanly', 'Cleared saved conversation & started a fresh thread.', 'info');
  }, [clearChat, crop, showToast, stopGeneration, threadId, uid]);

  const handleImageFile = async (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    setIsPreparingImage(true);
    try {
      const resized = await resizeImageForDiagnosis(file, {
        maxDimension: 640,
        quality: 0.8,
      });
      setAttachedImage(resized.dataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to prepare image.';
      showToast('Image error', msg, 'warning');
    } finally {
      setIsPreparingImage(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast(
        'Voice not supported in this browser',
        'Please type your question or try Chrome/Edge.',
        'info'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      showToast('Microphone unavailable', 'Check browser mic permissions.', 'warning');
    }
  };

  if (!hydrated) {
    return (
      <AppShell
        title={copy.assistant.title}
        backHref={`/my-crops/${cropId}`}
        hideBottomNav
        fullScreen
      >
        <div className="p-6">
          <PageLoadingSkeleton />
        </div>
      </AppShell>
    );
  }

  if (!crop) {
    return (
      <AppShell title={copy.assistant.title} backHref="/my-crops" hideBottomNav fullScreen>
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            title="Crop not found"
            description="Select an active crop from My Crops to chat with its personal assistant."
            action={
              <Button asChild>
                <Link href="/my-crops">Go to My Crops</Link>
              </Button>
            }
          />
        </div>
      </AppShell>
    );
  }

  const daysSinceSowing = daysBetween(crop.sowingDate, todayIso);
  const suggestedQuestions = language === 'hi' ? SUGGESTED_QUESTIONS_HI : SUGGESTED_QUESTIONS_EN;
  const hasUserMessages = messages.some((m) => m.role === 'user');

  const contextPanelContent = (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#15803D]" />
          <h2 className="text-sm font-extrabold text-[#14281D]">LangGraph Live Context</h2>
        </div>
        <button
          type="button"
          onClick={() => setContextOpen(false)}
          className="rounded-lg p-1 text-[#52665A] hover:bg-[#F3F8F1] cursor-pointer"
          aria-label="Close context panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Model & Thread Engine */}
      <div className="rounded-2xl border border-[#DCEAD8] bg-[#F7FBF5] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
            <Cpu className="h-3.5 w-3.5 text-[#15803D]" />
            Google Lite Model
          </span>
          <Badge variant="default" className="text-[10px]">
            LangGraph Active
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {LITE_MODEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedModel(opt.id)}
              className={cn(
                'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer',
                selectedModel === opt.id
                  ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                  : 'border-[#DCE6DA] bg-white text-[#42594B] hover:border-[#9AD0A9]'
              )}
            >
              <span>{opt.label}</span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold">
                {opt.badge}
              </span>
            </button>
          ))}
        </div>

        <p className="text-[11px] leading-relaxed text-[#52665A]">
          Stateful graph manages crop memory, sliding window trimming, weather alerts, and action tools across turns.
        </p>
      </div>

      {/* Crop Snapshot */}
      <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3.5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EEF4EC]">
            <SafeImage src={crop.image} alt={crop.name} fill className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#14281D]">
              {language === 'hi' ? crop.nameHi : crop.name} ({crop.variety})
            </p>
            <p className="truncate text-xs text-[#52665A]">
              {crop.fieldName} · {formatLandSize(crop.landSize, crop.landUnit)}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#355241]">
              Day {daysSinceSowing} · {crop.currentStageName}
            </span>
            <span className="text-[#15803D]">{crop.lifecycleProgress}%</span>
          </div>
          <Progress value={crop.lifecycleProgress} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-[#F6FAF4] p-2">
            <p className="text-[#5E7467]">Soil Moisture</p>
            <p className="font-bold text-[#14281D]">
              {weatherInsights?.soilMoisturePercent ?? crop.management.irrigation.soilMoisturePercent}% ({weatherInsights?.soilMoistureStatus ?? crop.management.irrigation.soilMoistureStatus})
            </p>
          </div>
          <div className="rounded-xl bg-[#F6FAF4] p-2">
            <p className="text-[#5E7467]">Preference</p>
            <p className="font-bold text-[#14281D]">{crop.conditions.farmingPreference}</p>
          </div>
          <div className="rounded-xl bg-[#F6FAF4] p-2">
            <p className="text-[#5E7467]">Soil & Drainage</p>
            <p className="truncate font-bold text-[#14281D]">{crop.location.soilType}</p>
          </div>
          <div className="rounded-xl bg-[#F6FAF4] p-2">
            <p className="text-[#5E7467]">Est. Harvest</p>
            <p className="font-bold text-[#14281D]">
              {formatReadableDate(crop.estimatedHarvestDate)}
            </p>
          </div>
        </div>
      </div>

      {/* Editable Crop Growth Timeline */}
      <div className="rounded-2xl border border-[#DCEAD8] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#14281D]">
            <GitBranch className="h-4 w-4 text-[#15803D]" />
            Crop Growth Timeline
          </span>
          <button
            type="button"
            onClick={() => {
              if (timelineEditorOpen) {
                setTimelineEditorOpen(false);
              } else {
                openTimelineEditor();
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#EEF6EC] px-2.5 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
            <span>{timelineEditorOpen ? 'Close' : 'Edit'}</span>
          </button>
        </div>

        {/* Compact Stage Steps Strip */}
        <div className="flex flex-wrap gap-1">
          {(crop.stages ?? []).map((stage) => {
            const isCurrent = stage.status === 'current';
            const isDone = stage.status === 'completed';
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  setDraftStageId(stage.id);
                  setDraftStagePct(isCurrent ? stage.progressPercent : 62);
                  setDraftHarvestDate(crop.estimatedHarvestDate);
                  setDraftNextActivity(crop.nextActivity);
                  setTimelineEditorOpen(true);
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer',
                  isCurrent
                    ? 'border-[#15803D] bg-[#15803D] text-white'
                    : isDone
                      ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]'
                      : 'border-[#DCE6DA] bg-[#F8FAF7] text-[#5E7467] hover:border-[#9AD0A9]'
                )}
                title={`Set timeline stage to ${stage.name}`}
              >
                {isDone ? <Check className="h-2.5 w-2.5" /> : null}
                <span>{stage.name}</span>
              </button>
            );
          })}
        </div>

        {timelineEditorOpen ? (
          <div className="space-y-2.5 rounded-xl border border-[#DCEAD8] bg-[#F7FBF5] p-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#355241]">
                Current Growth Stage
              </label>
              <select
                value={draftStageId}
                onChange={(e) => setDraftStageId(e.target.value as GrowthStageId)}
                className="h-9 w-full rounded-xl border border-[#D4DFD1] bg-white px-2.5 text-xs font-semibold text-[#14281D] focus:border-[#15803D] focus:outline-none"
              >
                {CROP_STAGE_DEFINITIONS.map((st) => (
                  <option key={st.id} value={st.id}>
                    {language === 'hi' ? `${st.name} (${st.nameHi})` : st.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-[#355241]">
                <span>Stage Completion</span>
                <span className="text-[#15803D]">{draftStagePct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={draftStagePct}
                onChange={(e) => setDraftStagePct(Number(e.target.value))}
                className="w-full accent-[#15803D]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#355241]">
                Estimated Harvest Date
              </label>
              <input
                type="date"
                value={draftHarvestDate}
                onChange={(e) => setDraftHarvestDate(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#D4DFD1] bg-white px-2.5 text-xs font-semibold text-[#14281D] focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#355241]">
                Next Priority Action
              </label>
              <input
                type="text"
                value={draftNextActivity}
                onChange={(e) => setDraftNextActivity(e.target.value)}
                placeholder="e.g., Prepare CRI irrigation"
                className="h-9 w-full rounded-xl border border-[#D4DFD1] bg-white px-2.5 text-xs text-[#14281D] focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <Button
              type="button"
              size="sm"
              onClick={handleManualTimelineSave}
              className="h-8 w-full rounded-xl text-xs font-bold"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Growth Timeline</span>
            </Button>
          </div>
        ) : (
          <p className="text-[11px] text-[#52665A]">
            Click any stage badge or ask AI (&ldquo;Move crop timeline to Flowering&rdquo;) to update lifecycle stages live.
          </p>
        )}
      </div>

      {/* Weather Snapshot & Field Location Pin */}
      <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#14281D]">
            <CloudSun className="h-4 w-4 text-amber-600" />
            Weather &amp; Plot Pin
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#15803D]">
              {cropWeather ? `${cropWeather.currentTemp}°C` : 'Loading...'}
            </span>
            <button
              type="button"
              onClick={() => setPinEditorOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EEF6EC] px-2 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
            >
              <MapPin className="h-3 w-3" />
              <span>
                {pinEditorOpen
                  ? 'Close'
                  : typeof crop.location.latitude === 'number'
                    ? 'Pinned'
                    : 'Pin Field'}
              </span>
            </button>
          </div>
        </div>
        {typeof crop.location.latitude === 'number' &&
        typeof crop.location.longitude === 'number' ? (
          <p className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
            <MapPin className="h-3 w-3 text-[#15803D]" />
            <span>
              {crop.location.pinnedLabel ? `${crop.location.pinnedLabel} · ` : ''}
              {crop.location.latitude.toFixed(4)}°N, {crop.location.longitude.toFixed(4)}°E
            </span>
          </p>
        ) : null}
        {cropWeather ? (
          <>
            <p className="text-xs text-[#52665A]">
              {cropWeather.locationLabel} · {cropWeather.condition} · Humidity {cropWeather.humidity}%
              {typeof cropWeather.soilMoistureTopPercent === 'number'
                ? ` · Soil ${cropWeather.soilMoistureTopPercent}%`
                : ''}
            </p>
            {cropWeather.forecast[1] ? (
              <p className="rounded-xl bg-amber-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                Tomorrow ({cropWeather.forecast[1].dateLabel}): {cropWeather.forecast[1].condition} (
                {cropWeather.forecast[1].rainProbability}% rain)
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-xs text-[#52665A]">
            Fetching live Open-Meteo weather for {crop.location.village}, {crop.location.district}...
          </p>
        )}

        {pinEditorOpen ? (
          <FieldLocationPinPicker
            compact
            latitude={crop.location.latitude}
            longitude={crop.location.longitude}
            pinnedLabel={crop.location.pinnedLabel}
            fallbackLocationText={`${crop.location.village}, ${crop.location.district}`}
            onPinChange={(pin) => {
              updateCrop(crop.id, {
                location: {
                  ...crop.location,
                  latitude: pin?.latitude,
                  longitude: pin?.longitude,
                  pinnedLabel: pin?.pinnedLabel,
                },
              });
              setPinEditorOpen(false);
              showToast(
                pin ? 'Field pin saved' : 'Field pin cleared',
                pin
                  ? `Loading Open-Meteo telemetry for ${pin.latitude.toFixed(4)}°N, ${pin.longitude.toFixed(4)}°E.`
                  : `Using ${crop.location.village}, ${crop.location.district} weather.`
              );
            }}
          />
        ) : null}
      </div>

      {/* Current Only Alerts in Context */}
      <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#14281D]">
            <Bell className="h-3.5 w-3.5 text-amber-600" />
            Current Crop Alerts ({cropAlerts.length})
          </span>
          <Link href="/alerts" className="text-[11px] font-bold text-[#15803D] hover:underline">
            All Alerts
          </Link>
        </div>

        {cropAlerts.length === 0 ? (
          <p className="rounded-xl bg-[#F6FAF4] px-3 py-2 text-[11px] text-[#52665A]">
            No urgent current alerts for {crop.name}. Weather & lifecycle signals are normal.
          </p>
        ) : (
          <div className="space-y-2">
            {cropAlerts.slice(0, 5).map((alert) => {
              const priStyle =
                alert.priority === 'high'
                  ? 'border-red-200 bg-red-50/80 text-red-900'
                  : alert.priority === 'medium'
                    ? 'border-amber-200 bg-amber-50/80 text-amber-900'
                    : 'border-sky-200 bg-sky-50/80 text-sky-900';
              const badgeStyle =
                alert.priority === 'high'
                  ? 'bg-red-600 text-white'
                  : alert.priority === 'medium'
                    ? 'bg-amber-600 text-white'
                    : 'bg-sky-700 text-white';
              return (
                <div key={alert.id} className={cn('rounded-xl border p-2.5 space-y-1', priStyle)}>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={cn('rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase', badgeStyle)}>
                      {alert.priority}
                    </span>
                    {alert.dueBadge ? (
                      <span className="truncate text-[10px] font-bold opacity-85">
                        {alert.dueBadge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs font-bold leading-snug">{alert.title}</p>
                  <p className="line-clamp-2 text-[11px] leading-snug opacity-90">
                    {alert.explanation}
                  </p>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() =>
                      void sendQuestion(
                        `Regarding current ${alert.priority} alert "${alert.title}": ${alert.suggestedAction} How should I handle this right now?`
                      )
                    }
                    className="text-[11px] font-extrabold text-[#14532D] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    Ask AI about this alert →
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl bg-[#F6FAF4] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[#355241]">
            <Stethoscope className="h-3.5 w-3.5 text-[#15803D]" />
            Diagnosis Scans
          </span>
          <span className="font-bold text-[#14281D]">{cropDiagnoses.length}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button asChild size="sm" variant="outline" className="h-9 rounded-xl text-xs">
            <Link href={`/my-crops/${crop.id}`}>
              <Sprout className="h-3.5 w-3.5" />
              <span>Crop Details</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="h-9 rounded-xl text-xs">
            <Link href={`/diagnosis?cropId=${crop.id}`}>
              <ScanLine className="h-3.5 w-3.5" />
              <span>Leaf Scan</span>
            </Link>
          </Button>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void handleResetChat()}
          className="h-9 w-full rounded-xl border-red-200 text-xs font-bold text-red-700 hover:bg-red-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Chat History</span>
        </Button>
      </div>
    </div>
  );

  return (
    <AppShell
      title={`${language === 'hi' ? crop.nameHi : crop.name} AI Assistant`}
      subtitle={`${crop.fieldName} · ${formatLandSize(crop.landSize, crop.landUnit)} · ${crop.currentStageName}`}
      backHref={`/my-crops/${crop.id}`}
      hideBottomNav
      fullScreen
      headerRight={
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="hidden items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#14532D] lg:inline-flex">
            <Sparkles className="h-3 w-3 text-[#15803D]" />
            <span>{selectedModel}</span>
          </span>

          <Button
            type="button"
            size="sm"
            variant={contextOpen ? 'secondary' : 'outline'}
            onClick={() => setContextOpen((v) => !v)}
            className="h-9 rounded-xl text-xs font-bold"
            aria-label="Toggle farm context panel"
          >
            {contextOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Context</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleResetChat()}
            className="h-9 rounded-xl border-red-200 bg-white text-xs font-bold text-red-700 hover:bg-red-50"
            title="Reset chat history"
            aria-label="Reset chat"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Chat</span>
          </Button>
        </div>
      }
    >
      <div className="relative flex min-h-0 flex-1 w-full overflow-hidden">
        {/* Main Full-Screen Chat Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#F8FAF5]">
          {/* Slim Live Context Bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2EAE0] bg-[#F2F8F0] px-3 py-1.5 text-[11px] font-semibold text-[#355241] sm:px-5">
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#14532D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                {copy.assistant.contextAccess}:
              </span>
              <button
                type="button"
                onClick={openTimelineEditor}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 border border-[#DCE6DA] hover:border-[#15803D] hover:text-[#15803D] cursor-pointer"
                title="Change crop growth timeline"
              >
                <span>Day {daysSinceSowing} · {crop.currentStageName}</span>
                <Pencil className="h-2.5 w-2.5 text-[#15803D]" />
              </button>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 border border-[#DCE6DA]">
                <Droplets className="h-3 w-3 text-[#15803D]" />
                {weatherInsights?.soilMoisturePercent ?? crop.management.irrigation.soilMoisturePercent}% moisture
              </span>
              {cropWeather ? (
                <span className="hidden shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 border border-[#DCE6DA] sm:inline-flex">
                  <CloudSun className="h-3 w-3 text-amber-600" />
                  {cropWeather.currentTemp}°C · {cropWeather.forecast[1]?.rainProbability ?? cropWeather.rainProbability}% rain tomorrow
                </span>
              ) : null}
              {cropAlerts.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setContextOpen(true)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-bold cursor-pointer',
                    cropAlerts.some((a) => a.priority === 'high')
                      ? 'bg-red-100 text-red-900 hover:bg-red-200'
                      : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                  )}
                >
                  <Bell className="h-3 w-3" />
                  <span>{cropAlerts.length} current alert{cropAlerts.length > 1 ? 's' : ''}</span>
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setContextOpen((v) => !v)}
              className="shrink-0 font-bold text-[#15803D] hover:underline cursor-pointer"
            >
              {contextOpen ? 'Hide' : 'Inspect'}
            </button>
          </div>

          {/* Scrollable Conversation Area */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
              {!hasUserMessages && messages.length === 0 ? (
                <div className="rounded-3xl border border-[#DCEAD8] bg-white p-5 shadow-xs sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#EEF4EC]">
                      <SafeImage src={crop.image} alt={crop.name} fill className="object-cover" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-[#14281D] sm:text-lg">
                          {language === 'hi'
                            ? `${crop.nameHi} (${crop.variety}) विशेषज्ञ सलाहकार`
                            : `${crop.name} (${crop.variety}) AI Agronomist`}
                        </h2>
                        <Badge variant="default" className="text-[10px]">
                          LangGraph + {selectedModel}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-[#52665A] sm:text-sm">
                        {language === 'hi'
                          ? `मैं आपके ${crop.fieldName} (${formatLandSize(crop.landSize, crop.landUnit)}), मिट्टी (${crop.location.soilType}), मौसम और सिंचाई डेटा के साथ तैयार हूँ।`
                          : `Ready with live context on ${crop.fieldName} (${formatLandSize(crop.landSize, crop.landUnit)}), ${crop.location.soilType}, ${crop.management.irrigation.soilMoisturePercent}% soil moisture, and local weather.`}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {messages.map((msg) => (
                <AIChatMessage
                  key={msg.id}
                  message={msg}
                  onFollowUp={(q) => void sendQuestion(q)}
                  onApplyAction={handleApplyAction}
                />
              ))}

              {streamingMsg ? <AIChatMessage message={streamingMsg} /> : null}

              {isSending && !streamingMsg ? (
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#15803D] to-[#14532D] text-white shadow-xs">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl border border-[#DCEAD8] bg-white px-4 py-3 text-xs font-semibold text-[#355241]">
                    <div className="flex items-center gap-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-[#15803D]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-[#15803D] [animation-delay:0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-[#15803D] [animation-delay:0.3s]" />
                    </div>
                    <span>{statusStage || 'Thinking with Gemini Flash Lite...'}</span>
                  </div>
                </div>
              ) : null}

              {chatError ? (
                <div className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <p className="font-bold">Could not complete AI reply</p>
                      <p className="mt-0.5 text-red-800">{chatError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChatError(null)}
                    className="rounded-lg p-1 text-red-700 hover:bg-red-100 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <div ref={bottomRef} />
            </div>
          </div>

          {/* Docked Full-Width Composer */}
          <div className="shrink-0 border-t border-[#E2EAE0] bg-white/95 backdrop-blur-md px-3 py-2.5 sm:px-6 sm:py-3.5">
            <div className="mx-auto w-full max-w-4xl space-y-2">
              {/* Quick Prompt Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    disabled={isSending}
                    className="shrink-0 rounded-full border border-[#CBE2C8] bg-[#FAFDF9] px-3 py-1.5 text-xs font-semibold text-[#14532D] transition-all hover:border-[#15803D] hover:bg-[#DCFCE7] disabled:opacity-50 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleImageFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  void handleImageFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              {attachedImage ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#DCE6DA] bg-[#F6FAF4] p-2">
                  <div className="relative h-14 w-14 overflow-hidden rounded-xl">
                    <SafeImage
                      src={attachedImage}
                      alt="Attachment preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <p className="flex-1 text-xs font-semibold text-[#14532D]">
                    Crop photo optimized & attached · Ready for Gemini Vision
                  </p>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="rounded-lg p-1.5 text-[#52665A] hover:bg-white cursor-pointer"
                    aria-label="Remove attachment"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              {listening ? (
                <div className="flex items-center gap-2 rounded-xl bg-[#DCFCE7] px-3 py-1.5 text-xs font-bold text-[#14532D]">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#15803D]" />
                  <span>
                    {language === 'hi'
                      ? 'बोलिए, सुन रहे हैं...'
                      : 'Listening for your question...'}
                  </span>
                </div>
              ) : null}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuestion(input, attachedImage);
                }}
                className="flex items-end gap-1.5 rounded-2xl border border-[#DCE6DA] bg-[#FAFDF9] p-1.5 focus-within:border-[#15803D] focus-within:bg-white sm:gap-2 sm:p-2"
              >
                <div className="flex shrink-0 items-center">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={isPreparingImage || isSending}
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach crop photo"
                    aria-label="Attach crop photo"
                    className="h-9 w-9 rounded-xl"
                  >
                    <ImagePlus className="h-4.5 w-4.5 text-[#15803D]" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={isPreparingImage || isSending}
                    onClick={() => cameraInputRef.current?.click()}
                    title="Capture crop photo"
                    aria-label="Capture crop photo"
                    className="h-9 w-9 rounded-xl"
                  >
                    <Camera className="h-4.5 w-4.5 text-[#15803D]" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant={listening ? 'secondary' : 'ghost'}
                    disabled={isSending}
                    onClick={toggleVoiceInput}
                    title="Voice input"
                    aria-label="Voice input"
                    className="h-9 w-9 rounded-xl"
                  >
                    {listening ? (
                      <MicOff className="h-4.5 w-4.5 text-red-600" />
                    ) : (
                      <Mic className="h-4.5 w-4.5 text-[#15803D]" />
                    )}
                  </Button>
                </div>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if ((input.trim() || attachedImage) && !isSending) {
                        void sendQuestion(input, attachedImage);
                      }
                    }
                  }}
                  placeholder={copy.assistant.inputPlaceholder}
                  className="max-h-36 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[#14281D] placeholder:text-[#7E9285] focus:outline-none"
                />

                {isSending ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={stopGeneration}
                    className="h-10 w-10 shrink-0 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                    aria-label="Stop response"
                    title="Stop response"
                  >
                    <Square className="h-4 w-4 fill-current" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="icon"
                    disabled={(!input.trim() && !attachedImage) || isPreparingImage}
                    className="h-10 w-10 shrink-0 rounded-xl"
                    aria-label="Send message"
                  >
                    <Send className="h-4.5 w-4.5" />
                  </Button>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* Desktop Collapsible Context Sidebar */}
        {contextOpen ? (
          <aside className="hidden w-88 shrink-0 overflow-y-auto border-l border-[#E2EAE0] bg-[#FAFDF8] lg:block xl:w-96">
            {contextPanelContent}
          </aside>
        ) : null}

        {/* Mobile / Tablet Context Slide-over Drawer */}
        {contextOpen ? (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs lg:hidden">
            <div
              className="flex-1"
              onClick={() => setContextOpen(false)}
              aria-hidden="true"
            />
            <aside className="h-full w-80 max-w-[88vw] overflow-y-auto border-l border-[#E2EAE0] bg-[#FAFDF8] shadow-xl">
              {contextPanelContent}
            </aside>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}

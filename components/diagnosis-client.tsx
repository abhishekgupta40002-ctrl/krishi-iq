'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  BellPlus,
  BookmarkCheck,
  Calendar,
  Camera,
  CheckCircle2,
  Cpu,
  FlaskConical,
  ImagePlus,
  Loader2,
  MessageSquare,
  RotateCcw,
  ScanLine,
  Send,
  ShieldAlert,
  Shrink,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DiagnosisCard } from '@/components/diagnosis-card';
import { EmptyState } from '@/components/empty-state';
import { ImageUploader } from '@/components/image-uploader';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { SafeImage } from '@/components/safe-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useKrishi } from '@/context/krishi-context';
import { formatBytes, resizeImageForDiagnosis } from '@/lib/image-resize';
import { cn, createId, formatReadableDate } from '@/lib/utils';
import type { DiagnosisImageStats, DiagnosisReport } from '@/types/krishi';

const SCAN_STATES = [
  'Resizing & compressing crop photo',
  'Uploading optimized image to Gemini Vision',
  'Inspecting visible leaf & stem symptoms',
  'Evaluating disease & abiotic causes',
  'Preparing structured agronomic guidance',
];

const SYMPTOM_CHIPS = [
  'Yellowing leaves',
  'Brown circular spots',
  'Orange/yellow rust streaks',
  'White powdery mold',
  'Leaf curling & aphids',
];

const DURATION_OPTIONS = ['1–2 days', '3–5 days', '1 week', '2+ weeks', 'Not sure'];

interface FollowUpMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tokens?: number;
}

export function DiagnosisClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCropId = searchParams.get('cropId') ?? '';

  const {
    hydrated,
    isAuthenticated,
    language,
    copy,
    profile,
    weather,
    getWeatherForCrop,
    activeCrops,
    diagnoses,
    todayIso,
    addDiagnosis,
    saveDiagnosisToCrop,
    deleteDiagnosis,
    showToast,
  } = useKrishi();

  const userCrops = isAuthenticated ? activeCrops : [];

  const [selectedCropId, setSelectedCropId] = useState<string>(initialCropId);
  const [diagnoseWithoutCrop, setDiagnoseWithoutCrop] = useState(false);
  const [unregisteredCropName, setUnregisteredCropName] = useState('');
  const [manualLocation, setManualLocation] = useState('');

  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [imageStats, setImageStats] = useState<DiagnosisImageStats | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [tokenMode, setTokenMode] = useState<'eco' | 'balanced'>('balanced');

  const [symptomsText, setSymptomsText] = useState('');
  const [symptomsDuration, setSymptomsDuration] = useState('3–5 days');

  const [viewMode, setViewMode] = useState<'setup' | 'analyzing' | 'result'>('setup');
  const [scanStep, setScanStep] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<DiagnosisReport | null>(null);

  // Live Gemini Follow-up Q&A state per report ID
  const [qaOpen, setQaOpen] = useState(false);
  const [qaThreads, setQaThreads] = useState<Record<string, FollowUpMessage[]>>({});
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);

  const captureRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const qaSectionRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const effectiveCropId = selectedCropId || userCrops[0]?.id || '';
  const realDiagnoses = diagnoses.filter((d) => !d.id.startsWith('diag-demo-'));

  if (!hydrated) {
    return (
      <AppShell allowGuest title={copy.nav.diagnosis}>
        <PageLoadingSkeleton />
      </AppShell>
    );
  }

  const useRegisteredCrop = !diagnoseWithoutCrop && userCrops.length > 0;
  const selectedCrop = useRegisteredCrop
    ? userCrops.find((c) => c.id === effectiveCropId)
    : undefined;

  const targetMaxDim = tokenMode === 'eco' ? 512 : 640;

  const handleImageSource = async (source: File | string) => {
    setAnalysisError(null);
    setIsPreparingImage(true);
    try {
      const resized = await resizeImageForDiagnosis(source, {
        maxDimension: targetMaxDim,
        quality: 0.8,
      });
      setUploadedImage(resized.dataUrl);
      setImageStats(resized.stats);
      showToast(
        'Image optimized for Gemini',
        `${resized.stats.originalWidth}×${resized.stats.originalHeight} (${formatBytes(
          resized.stats.originalBytes
        )}) → ${resized.stats.resizedWidth}×${resized.stats.resizedHeight} (${formatBytes(
          resized.stats.resizedBytes
        )})`,
        'info'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to resize image.';
      setAnalysisError(msg);
      showToast('Image error', msg, 'warning');
    } finally {
      setIsPreparingImage(false);
    }
  };

  const toggleSymptomChip = (chip: string) => {
    const chipLower = chip.toLowerCase();
    setSymptomsText((prev) => {
      const parts = prev
        .split(/[.,]\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      const existsIdx = parts.findIndex((p) => p.toLowerCase() === chipLower);
      if (existsIdx >= 0) {
        parts.splice(existsIdx, 1);
      } else {
        parts.push(chip);
      }
      return parts.length > 0 ? `${parts.join(', ')}.` : '';
    });
  };

  const startAnalysis = async () => {
    if (!uploadedImage) {
      showToast('Upload a crop photo first', 'Capture, upload, or test with the sample photo.', 'warning');
      return;
    }

    setAnalysisError(null);
    setViewMode('analyzing');
    setScanStep(1);
    setQaOpen(false);
    setQaError(null);

    const stepTimers: number[] = [];
    stepTimers.push(window.setTimeout(() => setScanStep(2), 500));
    stepTimers.push(window.setTimeout(() => setScanStep(3), 1400));
    stepTimers.push(window.setTimeout(() => setScanStep(4), 2400));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const diagWeather = selectedCrop ? getWeatherForCrop(selectedCrop) ?? weather : weather;
      const weatherSummary = diagWeather
        ? `${diagWeather.currentTemp}°C, ${diagWeather.condition}, ${diagWeather.humidity}% RH, ${diagWeather.rainProbability}% rain probability${typeof diagWeather.soilMoistureTopPercent === 'number' ? `, topsoil moisture ${diagWeather.soilMoistureTopPercent}%` : ''}`
        : undefined;

      const cropContext = selectedCrop
        ? {
            cropId: selectedCrop.id,
            cropName: selectedCrop.name,
            variety: selectedCrop.variety,
            fieldName: selectedCrop.fieldName,
            stage: selectedCrop.currentStageName,
            soilType: selectedCrop.location.soilType,
            district: selectedCrop.location.district,
            state: selectedCrop.location.state,
            farmingPreference: selectedCrop.conditions.farmingPreference,
            weatherSummary,
          }
        : {
            cropName: unregisteredCropName.trim() || undefined,
            district: manualLocation.trim() || (isAuthenticated ? profile.district : undefined),
            state: isAuthenticated ? profile.state : undefined,
            weatherSummary,
          };

      const res = await fetch('/api/diagnosis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageDataUrl: uploadedImage,
          symptomsDescription: symptomsText.trim(),
          symptomsDuration,
          language,
          tokenMode,
          referenceDate: todayIso,
          cropContext,
          imageStats: imageStats ?? undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        report?: DiagnosisReport;
        error?: string;
      };

      if (!res.ok || !data.report) {
        throw new Error(data.error || `Diagnosis failed (HTTP ${res.status}).`);
      }

      const report = data.report;
      addDiagnosis(report);
      if (selectedCrop) {
        saveDiagnosisToCrop(report.id, selectedCrop.id, report);
      }

      setScanStep(5);
      setActiveReport(report);
      setViewMode('result');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setViewMode('setup');
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to complete Gemini diagnosis right now.';
      setAnalysisError(message);
      setViewMode('setup');
      showToast('Analysis did not complete', message, 'warning');
    } finally {
      stepTimers.forEach((t) => window.clearTimeout(t));
      abortRef.current = null;
    }
  };

  const cancelAnalysis = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setViewMode('setup');
  };

  const resetToSetup = () => {
    setUploadedImage(null);
    setImageStats(null);
    setSymptomsText('');
    setAnalysisError(null);
    setActiveReport(null);
    setQaOpen(false);
    setQaError(null);
    setViewMode('setup');
  };

  const handleSaveToCrop = () => {
    if (!activeReport) return;
    if (!isAuthenticated) {
      showToast('Sign in required', 'Sign in with Google to attach scans to your farm crops.', 'info');
      router.push('/login');
      return;
    }
    const targetCrop = selectedCrop ?? userCrops[0];
    if (!targetCrop) {
      showToast('No registered crop yet', 'Add a crop first to attach diagnosis history.', 'warning');
      router.push('/my-crops/add');
      return;
    }
    saveDiagnosisToCrop(activeReport.id, targetCrop.id, activeReport);
    setActiveReport({
      ...activeReport,
      cropId: targetCrop.id,
      cropName: `${targetCrop.name} (${targetCrop.variety})`,
      fieldName: targetCrop.fieldName,
      savedToCrop: true,
    });
    showToast('Saved to My Crop', `Added report to ${targetCrop.name} activity log.`);
  };

  const handleDeleteReport = (reportId: string) => {
    deleteDiagnosis(reportId);
    if (activeReport?.id === reportId) {
      setActiveReport(null);
      setViewMode('setup');
    }
    showToast('Diagnosis deleted', 'Removed report from history.', 'info');
  };

  const sendFollowUpQuestion = async (questionText: string) => {
    if (!activeReport) return;
    const clean = questionText.trim();
    if (!clean || qaLoading) return;

    const existingThread = qaThreads[activeReport.id] ?? [];
    const userMsg: FollowUpMessage = {
      id: createId('q'),
      role: 'user',
      content: clean,
    };
    const updatedThread = [...existingThread, userMsg];
    setQaThreads((prev) => ({ ...prev, [activeReport.id]: updatedThread }));
    setQaInput('');
    setQaError(null);
    setQaLoading(true);

    try {
      const res = await fetch('/api/diagnosis/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report: activeReport,
          question: clean,
          history: existingThread.map((m) => ({ role: m.role, content: m.content })),
          language,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        answer?: string;
        tokenUsage?: { totalTokens?: number };
        error?: string;
      };

      if (!res.ok || !data.answer) {
        throw new Error(data.error || `Failed to get Gemini response (HTTP ${res.status}).`);
      }

      const aiMsg: FollowUpMessage = {
        id: createId('a'),
        role: 'assistant',
        content: data.answer,
        tokens: data.tokenUsage?.totalTokens,
      };
      setQaThreads((prev) => ({
        ...prev,
        [activeReport.id]: [...(prev[activeReport.id] ?? updatedThread), aiMsg],
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to ask Gemini right now.';
      setQaError(msg);
    } finally {
      setQaLoading(false);
    }
  };

  const activeThread = activeReport ? qaThreads[activeReport.id] ?? [] : [];
  const followUpQuickPrompts =
    language === 'hi'
      ? [
          'क्या मैं आज सिंचाई कर सकता हूँ?',
          'इसके लिए जैविक या सुरक्षित उपाय क्या हैं?',
          'यह बीमारी कितनी तेजी से फैल सकती है?',
          'आसपास के पौधों को कैसे बचाएं?',
        ]
      : [
          'Can I irrigate my field today?',
          'What organic or safer treatment options work?',
          'How quickly can this spread to nearby plants?',
          'What signs should I check on my follow-up date?',
        ];

  return (
    <AppShell
      allowGuest
      title={copy.nav.diagnosis}
      subtitle="Live Gemini Vision leaf & crop diagnosis · Automatic image resizing"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <input
          ref={captureRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImageSource(file);
            e.target.value = '';
          }}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImageSource(file);
            e.target.value = '';
          }}
        />

        {/* ANALYZING STATE */}
        {viewMode === 'analyzing' && uploadedImage ? (
          <Card className="overflow-hidden border-[#86EFAC] p-5 sm:p-7">
            <div className="mx-auto max-w-lg space-y-6">
              <div className="relative h-64 w-full overflow-hidden rounded-3xl border-2 border-[#15803D] bg-black/5 sm:h-72">
                <SafeImage
                  src={uploadedImage}
                  alt="Scanning crop photo"
                  fill
                  className="object-cover"
                />
                <div className="animate-scan-beam absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#4ADE80] to-transparent shadow-[0_0_16px_4px_rgba(74,222,128,0.85)]" />
                <div className="pointer-events-none absolute inset-4 rounded-2xl border border-white/50" />
                <div className="absolute bottom-3 left-3 rounded-full bg-[#14532D]/85 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs">
                  Gemini Vision Analysis Active...
                </div>
              </div>

              <div className="space-y-2.5">
                {SCAN_STATES.map((label, idx) => {
                  const done = scanStep > idx;
                  const active = scanStep === idx;
                  return (
                    <div
                      key={label}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition-all',
                        done
                          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
                          : active
                            ? 'border-[#15803D] bg-white text-[#14281D] shadow-xs'
                            : 'border-[#E6EFE4] bg-[#FAFDF9] text-[#7E9285]'
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                      ) : active ? (
                        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#15803D]" />
                      ) : (
                        <span className="h-5 w-5 shrink-0 rounded-full border border-[#CBD8C9]" />
                      )}
                      <span className="font-semibold">{label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <Button type="button" variant="outline" size="sm" onClick={cancelAnalysis}>
                  Cancel Scan
                </Button>
              </div>
            </div>
          </Card>
        ) : null}

        {/* RESULT STATE */}
        {viewMode === 'result' && activeReport ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-xs font-medium text-[#14532D] sm:text-sm">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p>{copy.diagnosis.disclaimer}</p>
            </div>

            <Card className="overflow-hidden border-[#DCE9D8]">
              <div className="grid md:grid-cols-12">
                <div className="relative h-60 bg-[#EEF4EC] md:col-span-5 md:h-auto">
                  <SafeImage
                    src={activeReport.imageUrl}
                    alt={activeReport.suspectedDisease}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <Badge
                      variant={
                        activeReport.severity === 'High'
                          ? 'danger'
                          : activeReport.severity === 'Moderate'
                            ? 'amber'
                            : 'default'
                      }
                    >
                      {activeReport.severity} Severity
                    </Badge>
                    {activeReport.isHealthy ? (
                      <Badge variant="solid">Healthy Foliage</Badge>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-4 p-5 sm:p-6 md:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{activeReport.cropName}</Badge>
                      {activeReport.fieldName ? (
                        <Badge variant="neutral">{activeReport.fieldName}</Badge>
                      ) : null}
                      <Badge variant="sky">
                        <Sparkles className="h-3 w-3" />
                        {activeReport.modelUsed || 'Gemini Vision'}
                      </Badge>
                    </div>
                    <h2 className="mt-2 text-xl font-extrabold text-[#14281D] sm:text-2xl">
                      {activeReport.suspectedDisease}
                    </h2>
                    <p className="mt-1 text-xs text-[#52665A]">
                      Assessed on {formatReadableDate(activeReport.createdAt)} · Symptom Duration:{' '}
                      {activeReport.symptomsDuration}
                    </p>
                  </div>

                  {activeReport.summaryNote ? (
                    <p className="rounded-2xl border border-[#E2EAE0] bg-[#FAFDF9] px-3.5 py-2.5 text-xs leading-relaxed text-[#2C4435] sm:text-sm">
                      {activeReport.summaryNote}
                    </p>
                  ) : null}

                  <div className="rounded-2xl border border-[#E2EAE0] bg-[#FAFDF9] p-3.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#355241]">Gemini Visual Confidence</span>
                      <span className="text-[#15803D]">{activeReport.confidencePercent}%</span>
                    </div>
                    <Progress value={activeReport.confidencePercent} className="mt-2" />
                  </div>

                  {activeReport.imageStats || activeReport.tokenUsage ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#42594B]">
                      {activeReport.imageStats ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#DCE6DA] bg-white px-2.5 py-1">
                          <Shrink className="h-3 w-3 text-[#15803D]" />
                          {activeReport.imageStats.originalWidth}×
                          {activeReport.imageStats.originalHeight} (
                          {formatBytes(activeReport.imageStats.originalBytes)}) →{' '}
                          {activeReport.imageStats.resizedWidth}×
                          {activeReport.imageStats.resizedHeight} (
                          {formatBytes(activeReport.imageStats.resizedBytes)})
                        </span>
                      ) : null}
                      {activeReport.tokenUsage ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#DCE6DA] bg-white px-2.5 py-1">
                          <Cpu className="h-3 w-3 text-[#15803D]" />
                          {activeReport.tokenUsage.imageTokens} image tokens ·{' '}
                          {activeReport.tokenUsage.totalTokens} total tokens
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
                    <Calendar className="h-4 w-4 text-[#15803D]" />
                    <span>
                      Recommended Follow-up Check: {formatReadableDate(activeReport.followUpDate)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Detailed Sections */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="p-5">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-[#14281D]">
                  <Stethoscope className="h-4.5 w-4.5 text-[#15803D]" />
                  <span>Identified Symptoms</span>
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#355241] sm:text-sm">
                  {activeReport.identifiedSymptoms.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>

                <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-[#5E7467]">
                  Possible Alternative Causes
                </h4>
                <ul className="mt-2 space-y-1.5 text-xs text-[#52665A]">
                  {activeReport.alternativeCauses.map((alt) => (
                    <li key={alt} className="flex items-start gap-2">
                      <span>•</span>
                      <span>{alt}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-[#14281D]">
                  <ShieldAlert className="h-4.5 w-4.5 text-amber-600" />
                  <span>Immediate Recommended Actions</span>
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#14532D] sm:text-sm">
                  {activeReport.immediateActions.map((act) => (
                    <li
                      key={act}
                      className="flex items-start gap-2 rounded-xl bg-[#F4FAF2] px-3 py-2 font-medium"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-[#14281D]">
                  <FlaskConical className="h-4.5 w-4.5 text-[#15803D]" />
                  <span>Treatment Considerations</span>
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#355241] sm:text-sm">
                  {activeReport.treatmentConsiderations.map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="text-base font-extrabold text-[#14281D]">
                  Preventive Measures
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#355241] sm:text-sm">
                  {activeReport.preventiveMeasures.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <Button
                type="button"
                variant={activeReport.savedToCrop ? 'secondary' : 'default'}
                onClick={handleSaveToCrop}
              >
                <BookmarkCheck className="h-4 w-4" />
                <span>{activeReport.savedToCrop ? 'Saved to My Crop' : 'Save to My Crop'}</span>
              </Button>

              <Button
                type="button"
                variant={qaOpen ? 'secondary' : 'outline'}
                onClick={() => {
                  setQaOpen(true);
                  window.setTimeout(() => {
                    qaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
              >
                <MessageSquare className="h-4 w-4 text-[#15803D]" />
                <span>Ask AI About Diagnosis</span>
              </Button>

              <Button asChild type="button" variant="outline">
                <Link href="/alerts">
                  <BellPlus className="h-4 w-4 text-amber-600" />
                  <span>View Crop Alerts</span>
                </Link>
              </Button>

              <Button type="button" variant="outline" onClick={resetToSetup}>
                <RotateCcw className="h-4 w-4" />
                <span>Scan Another Crop</span>
              </Button>
            </div>

            {/* Live Gemini Follow-up Q&A */}
            {qaOpen ? (
              <div ref={qaSectionRef}>
                <Card className="space-y-4 border-[#BBF7D0] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 text-base font-extrabold text-[#14281D]">
                        <Sparkles className="h-4.5 w-4.5 text-[#15803D]" />
                        <span>Ask Gemini Agronomist About This Report</span>
                      </h3>
                      <p className="mt-0.5 text-xs text-[#52665A]">
                        Live follow-up answers grounded in this diagnosis for {activeReport.cropName}
                      </p>
                    </div>
                    {activeReport.cropId ? (
                      <Link
                        href={`/my-crops/${activeReport.cropId}`}
                        className="text-xs font-bold text-[#15803D] hover:underline"
                      >
                        View Crop Details →
                      </Link>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {followUpQuickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={qaLoading}
                        onClick={() => void sendFollowUpQuestion(prompt)}
                        className="rounded-full border border-[#DCE6DA] bg-[#FAFDF9] px-3 py-1.5 text-xs font-semibold text-[#14532D] transition-colors hover:border-[#15803D] hover:bg-[#DCFCE7]/50 disabled:opacity-50 cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {activeThread.length > 0 ? (
                    <div className="space-y-3 rounded-2xl border border-[#E6EFE4] bg-[#FAFDF9] p-4">
                      {activeThread.map((msg) => (
                        <div
                          key={msg.id}
                          className={cn(
                            'rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm',
                            msg.role === 'user'
                              ? 'ml-auto max-w-[88%] bg-[#15803D] font-medium text-white'
                              : 'mr-auto max-w-[94%] border border-[#DCE6DA] bg-white text-[#14281D]'
                          )}
                        >
                          <p className="whitespace-pre-line">{msg.content}</p>
                          {msg.tokens ? (
                            <p className="mt-1.5 text-[10px] font-semibold text-[#6D8275]">
                              {msg.tokens} tokens
                            </p>
                          ) : null}
                        </div>
                      ))}
                      {qaLoading ? (
                        <div className="inline-flex items-center gap-2 rounded-2xl border border-[#DCE6DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#52665A]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#15803D]" />
                          Asking Gemini...
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {qaError ? (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{qaError}</span>
                    </div>
                  ) : null}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendFollowUpQuestion(qaInput);
                    }}
                    className="flex gap-2"
                  >
                    <Input
                      value={qaInput}
                      onChange={(e) => setQaInput(e.target.value)}
                      placeholder="Ask about spray timing, dosage verification, irrigation, or spread risk..."
                      disabled={qaLoading}
                    />
                    <Button type="submit" disabled={qaLoading || !qaInput.trim()}>
                      {qaLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span className="sr-only sm:not-sr-only">Send</span>
                    </Button>
                  </form>
                </Card>
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteReport(activeReport.id)}
                className="text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete this report</span>
              </Button>
            </div>
          </div>
        ) : null}

        {/* SETUP / HOME STATE */}
        {viewMode === 'setup' ? (
          <>
            {!isAuthenticated ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE9D8] bg-white px-4 py-3 text-xs text-[#355241]">
                <span>
                  Running live Gemini Vision scans in local browser mode. Sign in to sync reports
                  to MongoDB and link them to your registered crops.
                </span>
                <Link
                  href="/login"
                  className="font-bold text-[#15803D] underline underline-offset-2"
                >
                  Sign in with Google
                </Link>
              </div>
            ) : null}

            {/* Hero Home Card */}
            <Card className="overflow-hidden border-[#DCE9D8] bg-gradient-to-br from-white via-[#F9FCF7] to-[#EFF8EE] p-5 sm:p-7">
              <div className="grid items-center gap-6 md:grid-cols-12">
                <div className="space-y-3 md:col-span-7">
                  <Badge variant="default">
                    <Sparkles className="h-3.5 w-3.5" />
                    Gemini Vision · Leaf & Symptom Scanner
                  </Badge>
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#14281D] sm:text-3xl">
                    {copy.diagnosis.heading}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#42594B]">
                    {copy.diagnosis.subheading}
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <Button
                      type="button"
                      size="lg"
                      disabled={isPreparingImage}
                      onClick={() => captureRef.current?.click()}
                    >
                      <Camera className="h-4.5 w-4.5" />
                      <span>{copy.diagnosis.capturePhoto}</span>
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      disabled={isPreparingImage}
                      onClick={() => galleryRef.current?.click()}
                    >
                      <ImagePlus className="h-4.5 w-4.5 text-[#15803D]" />
                      <span>{copy.diagnosis.uploadGallery}</span>
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      variant="secondary"
                      disabled={isPreparingImage}
                      onClick={() => void handleImageSource('/images/diagnosis-sample-leaf.jpg')}
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>{copy.diagnosis.trySample}</span>
                    </Button>
                  </div>
                </div>

                <div className="md:col-span-5">
                  <div className="relative mx-auto h-52 w-full max-w-xs overflow-hidden rounded-3xl border border-[#DCE6DA] bg-[#F8FAF5] shadow-sm">
                    <SafeImage
                      src="/images/diagnosis-scan-hero.jpg"
                      alt="KrishiIQ AI scanning a crop leaf"
                      fill
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* Upload & Symptom Details Form */}
            <Card className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-[#14281D]">
                  Crop Photo & Symptoms
                </h3>
                {userCrops.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setDiagnoseWithoutCrop((v) => !v)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer',
                      diagnoseWithoutCrop
                        ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-[#DCE6DA] bg-white text-[#52665A] hover:border-[#15803D]'
                    )}
                  >
                    {diagnoseWithoutCrop
                      ? '✓ Diagnosing without a registered crop'
                      : 'Diagnose without selecting a crop'}
                  </button>
                ) : null}
              </div>

              {analysisError ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 sm:text-sm">
                  <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600" />
                  <div className="flex-1">
                    <p>{analysisError}</p>
                  </div>
                </div>
              ) : null}

              {useRegisteredCrop ? (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#355241]">
                    Select Existing Crop
                  </label>
                  <select
                    value={effectiveCropId}
                    onChange={(e) => setSelectedCropId(e.target.value)}
                    className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  >
                    {userCrops.map((crop) => (
                      <option key={crop.id} value={crop.id}>
                        {crop.name} ({crop.variety}) — {crop.fieldName}
                      </option>
                    ))}
                  </select>

                  {selectedCrop ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2EAE0] bg-[#F6FAF4] px-3.5 py-2.5 text-xs">
                      <span className="font-bold text-[#14532D]">{selectedCrop.name}</span>
                      <span className="text-[#52665A]">· {selectedCrop.fieldName}</span>
                      <span className="text-[#52665A]">· {selectedCrop.currentStageName}</span>
                      <span className="text-[#52665A]">· {selectedCrop.location.soilType}</span>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Crop Name (Optional — Gemini can auto-detect)
                    </label>
                    <Input
                      value={unregisteredCropName}
                      onChange={(e) => setUnregisteredCropName(e.target.value)}
                      placeholder="e.g. Wheat, Potato, Tomato, Mustard..."
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      District / Location (Optional)
                    </label>
                    <Input
                      value={manualLocation}
                      onChange={(e) => setManualLocation(e.target.value)}
                      placeholder="e.g. Patna, Bihar"
                    />
                  </div>
                </div>
              )}

              <ImageUploader
                imageUrl={uploadedImage}
                imageStats={imageStats}
                maxDimension={targetMaxDim}
                onImageProcessed={(payload) => {
                  setAnalysisError(null);
                  if (!payload) {
                    setUploadedImage(null);
                    setImageStats(null);
                  } else {
                    setUploadedImage(payload.dataUrl);
                    setImageStats(payload.stats);
                  }
                }}
                onError={(msg) => {
                  setAnalysisError(msg);
                  showToast('Image error', msg, 'warning');
                }}
                title="Drop crop photo here or capture with camera"
                subtitle="Close-up daylight photos of leaves, stems, or pods are automatically resized & JPEG-compressed before sending to Gemini."
              />

              {/* Token Cost Optimization Selector */}
              <div className="rounded-2xl border border-[#E2EAE0] bg-[#FAFDF9] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#14281D]">
                      Image Token Optimization
                    </p>
                    <p className="text-[11px] text-[#52665A]">
                      All photos are resized client-side before upload. Choose Gemini vision resolution:
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTokenMode('eco')}
                      className={cn(
                        'rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                        tokenMode === 'eco'
                          ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-[#DCE6DA] bg-white text-[#52665A]'
                      )}
                    >
                      Eco · 512px (~266 img tokens)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTokenMode('balanced')}
                      className={cn(
                        'rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                        tokenMode === 'balanced'
                          ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-[#DCE6DA] bg-white text-[#52665A]'
                      )}
                    >
                      Balanced · 640px (~540 img tokens)
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                  Describe Symptoms (Optional)
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {SYMPTOM_CHIPS.map((chip) => {
                    const active = symptomsText.toLowerCase().includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleSymptomChip(chip)}
                        className={cn(
                          'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          active
                            ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                            : 'border-[#DCE6DA] bg-[#FAFDF9] text-[#355241] hover:border-[#15803D] hover:bg-[#DCFCE7]/40'
                        )}
                      >
                        {active ? `✓ ${chip}` : `+ ${chip}`}
                      </button>
                    );
                  })}
                </div>
                <Textarea
                  value={symptomsText}
                  onChange={(e) => setSymptomsText(e.target.value)}
                  placeholder="Describe spots, yellowing, curling, insects, or where on the plant it started..."
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-[#355241]">
                  How long have you noticed these symptoms?
                </label>
                <div className="flex flex-wrap gap-2">
                  {DURATION_OPTIONS.map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setSymptomsDuration(dur)}
                      className={cn(
                        'rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer',
                        symptomsDuration === dur
                          ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-[#DCE6DA] bg-white text-[#52665A]'
                      )}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                onClick={() => void startAnalysis()}
                disabled={!uploadedImage || isPreparingImage}
                className="w-full"
              >
                <ScanLine className="h-5 w-5" />
                <span>{copy.diagnosis.analyzeCrop}</span>
              </Button>
            </Card>

            {/* Recent Diagnosis History */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#14281D]">
                  {copy.diagnosis.recentHistory}
                </h3>
                <span className="text-xs font-semibold text-[#52665A]">
                  {realDiagnoses.length} saved {realDiagnoses.length === 1 ? 'report' : 'reports'}
                </span>
              </div>
              {realDiagnoses.length > 0 ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {realDiagnoses.map((report) => (
                    <DiagnosisCard
                      key={report.id}
                      report={report}
                      onSelect={() => {
                        setActiveReport(report);
                        setQaOpen(false);
                        setQaError(null);
                        setViewMode('result');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onDelete={() => handleDeleteReport(report.id)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ScanLine}
                  title="No diagnosis scans yet"
                  description="Upload or capture a crop photo above to run a live Gemini Vision inspection. Your real scan reports will appear here."
                />
              )}
            </section>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}

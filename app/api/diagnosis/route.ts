import { NextResponse } from 'next/server';
import { runGeminiCropDiagnosis, type GeminiCropContext } from '@/lib/gemini-diagnosis';
import type { DiagnosisImageStats, DiagnosisReport, Language } from '@/types/krishi';

const MAX_BASE64_BYTES = 2 * 1024 * 1024; // 2 MB server guard for resized images

interface DiagnoseRequestBody {
  imageDataUrl?: string;
  symptomsDescription?: string;
  symptomsDuration?: string;
  language?: Language;
  tokenMode?: 'eco' | 'balanced';
  referenceDate?: string;
  cropContext?: GeminiCropContext;
  imageStats?: DiagnosisImageStats;
}

function parseImageDataUrl(dataUrl: string): { mimeType: string; base64Data: string; decodedBytes: number } | null {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64Data = match[2];
  const padding = base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0;
  const decodedBytes = Math.floor((base64Data.length * 3) / 4) - padding;
  return { mimeType, base64Data, decodedBytes };
}

function computeFollowUpDate(referenceIso: string, days: number): string {
  const parsed = new Date(`${referenceIso}T00:00:00Z`);
  const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DiagnoseRequestBody;

    if (!body.imageDataUrl || typeof body.imageDataUrl !== 'string') {
      return NextResponse.json(
        { error: 'Please upload or capture a crop photo first.' },
        { status: 400 }
      );
    }

    const parsedImage = parseImageDataUrl(body.imageDataUrl.trim());
    if (!parsedImage) {
      return NextResponse.json(
        { error: 'Invalid image format. Please provide a resized JPEG, PNG, or WebP photo.' },
        { status: 400 }
      );
    }

    if (parsedImage.decodedBytes > MAX_BASE64_BYTES) {
      return NextResponse.json(
        {
          error:
            'Image payload exceeds 2 MB limit. Please allow automatic resizing before uploading to Gemini.',
        },
        { status: 413 }
      );
    }

    const language: Language = body.language === 'hi' ? 'hi' : 'en';
    const tokenMode: 'eco' | 'balanced' = body.tokenMode === 'eco' ? 'eco' : 'balanced';
    const symptomsDescription = (body.symptomsDescription ?? '').trim();
    const symptomsDuration = (body.symptomsDuration ?? 'Not specified').trim();
    const referenceDate =
      body.referenceDate && /^\d{4}-\d{2}-\d{2}$/.test(body.referenceDate)
        ? body.referenceDate
        : new Date().toISOString().slice(0, 10);

    const { result, modelUsed, tokenUsage } = await runGeminiCropDiagnosis({
      base64Data: parsedImage.base64Data,
      mimeType: parsedImage.mimeType,
      symptomsDescription,
      symptomsDuration,
      language,
      tokenMode,
      cropContext: body.cropContext,
    });

    if (!result.isPlantOrCrop) {
      return NextResponse.json(
        {
          error:
            result.rejectionReason ||
            (language === 'hi'
              ? 'इस फ़ोटो में फसल, पत्ती या पौधे के स्पष्ट लक्षण नहीं दिखे। कृपया दिन की रोशनी में प्रभावित पत्ती या पौधे की स्पष्ट फ़ोटो लें।'
              : 'No clear crop leaf, stem, or plant symptoms were detected in this image. Please capture a well-lit close-up of the affected plant.'),
          notAPlant: true,
        },
        { status: 422 }
      );
    }

    const ctx = body.cropContext;
    const resolvedCropName = ctx?.cropName
      ? ctx.variety
        ? `${ctx.cropName} (${ctx.variety})`
        : ctx.cropName
      : result.detectedCropGuess || (language === 'hi' ? 'फ़सल का नमूना' : 'Identified Crop Specimen');

    const report: DiagnosisReport = {
      id: `diag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cropId: ctx?.cropId || undefined,
      cropName: resolvedCropName,
      fieldName: ctx?.fieldName || undefined,
      imageUrl: body.imageDataUrl,
      suspectedDisease: result.suspectedDisease,
      severity: result.severity,
      confidencePercent: result.confidencePercent,
      symptomsDescription:
        symptomsDescription ||
        (language === 'hi'
          ? 'फ़ोटो के आधार पर दृश्य लक्षणों की जांच की गई।'
          : 'Assessed visually from uploaded crop photo.'),
      symptomsDuration,
      identifiedSymptoms: result.identifiedSymptoms,
      alternativeCauses: result.alternativeCauses,
      immediateActions: result.immediateActions,
      treatmentConsiderations: result.treatmentConsiderations,
      preventiveMeasures: result.preventiveMeasures,
      followUpDate: computeFollowUpDate(referenceDate, result.followUpDays),
      createdAt: referenceDate,
      savedToCrop: Boolean(ctx?.cropId),
      summaryNote: result.summaryNote || undefined,
      isHealthy: result.isHealthy,
      modelUsed,
      tokenMode,
      imageStats: body.imageStats,
      tokenUsage,
    };

    return NextResponse.json({ report });
  } catch (err) {
    console.error('POST /api/diagnosis failed:', err);
    const message = err instanceof Error ? err.message : 'Failed to analyze crop photo with Gemini.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

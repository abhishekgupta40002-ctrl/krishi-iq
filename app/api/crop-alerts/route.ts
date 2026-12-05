import { NextResponse } from 'next/server';
import {
  generateLiveCropAlerts,
  getCachedCropAlertsBundle,
  type CropAlertsRequestPayload,
} from '@/lib/crop-alerts-server';
import type { Crop, DiagnosisReport } from '@/types/krishi';

interface PostCropAlertsBody {
  location?: {
    village?: string;
    block?: string;
    district?: string;
    state?: string;
    latitude?: number;
    longitude?: number;
    label?: string;
  };
  crops?: Crop[];
  diagnoses?: DiagnosisReport[];
  todayIso?: string;
  forceRefresh?: boolean;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PostCropAlertsBody;
    const loc = body.location ?? {};

    const normalized: CropAlertsRequestPayload = {
      location: {
        village: (loc.village ?? '').trim(),
        block: (loc.block ?? '').trim(),
        district: (loc.district ?? 'Patna').trim() || 'Patna',
        state: (loc.state ?? 'Bihar').trim() || 'Bihar',
        latitude:
          typeof loc.latitude === 'number' && Number.isFinite(loc.latitude)
            ? loc.latitude
            : undefined,
        longitude:
          typeof loc.longitude === 'number' && Number.isFinite(loc.longitude)
            ? loc.longitude
            : undefined,
        label: (loc.label ?? '').trim(),
      },
      crops: Array.isArray(body.crops) ? body.crops : [],
      diagnoses: Array.isArray(body.diagnoses) ? body.diagnoses : [],
      todayIso:
        body.todayIso && /^\d{4}-\d{2}-\d{2}$/.test(body.todayIso)
          ? body.todayIso
          : new Date().toISOString().slice(0, 10),
    };

    const result = body.forceRefresh
      ? await generateLiveCropAlerts(normalized)
      : await getCachedCropAlertsBundle(JSON.stringify(normalized));

    return NextResponse.json({
      ...result,
      cacheSource: body.forceRefresh ? 'live' : 'server-cache',
    });
  } catch (err) {
    console.error('POST /api/crop-alerts failed:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to generate crop & weather alerts right now.',
      },
      { status: 500 }
    );
  }
}

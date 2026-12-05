import { NextResponse } from 'next/server';
import {
  deleteCropInMongo,
  getCropsFromMongo,
  upsertCropInMongo,
} from '@/lib/mongodb-service';
import type { Crop } from '@/types/krishi';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    if (!uid) {
      return NextResponse.json({ error: 'Missing uid query parameter.' }, { status: 400 });
    }
    const crops = await getCropsFromMongo(uid);
    return NextResponse.json({ crops });
  } catch (err) {
    console.error('GET /api/crops failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load crops from database.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { uid?: string; crop?: Crop };
    if (!body.uid?.trim() || !body.crop?.id) {
      return NextResponse.json({ error: 'Missing uid or crop payload.' }, { status: 400 });
    }
    await upsertCropInMongo(body.uid.trim(), body.crop);
    return NextResponse.json({ ok: true, crop: body.crop });
  } catch (err) {
    console.error('PUT /api/crops failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save crop.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    const cropId = searchParams.get('cropId')?.trim();
    if (!uid || !cropId) {
      return NextResponse.json({ error: 'Missing uid or cropId.' }, { status: 400 });
    }
    await deleteCropInMongo(uid, cropId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/crops failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete crop.' },
      { status: 500 }
    );
  }
}

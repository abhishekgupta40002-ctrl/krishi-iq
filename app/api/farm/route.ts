import { NextResponse } from 'next/server';
import {
  loadOrCreateFarmFromMongo,
  resetUserFarmInMongo,
  restoreSamplesInMongo,
} from '@/lib/mongodb-service';
import type { FarmerProfile } from '@/types/krishi';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    if (!uid) {
      return NextResponse.json({ error: 'Missing uid query parameter.' }, { status: 400 });
    }

    const bundle = await loadOrCreateFarmFromMongo(uid);
    return NextResponse.json(bundle);
  } catch (err) {
    console.error('GET /api/farm failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load farm data from database.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      uid?: string;
      name?: string;
      email?: string;
      photoUrl?: string;
      action?: 'load' | 'restore-samples' | 'reset';
      profile?: FarmerProfile;
    };

    const uid = body.uid?.trim();
    if (!uid) {
      return NextResponse.json({ error: 'Missing uid.' }, { status: 400 });
    }

    if (body.action === 'restore-samples') {
      await restoreSamplesInMongo(uid);
      const bundle = await loadOrCreateFarmFromMongo(uid);
      return NextResponse.json(bundle);
    }

    if (body.action === 'reset' && body.profile) {
      await resetUserFarmInMongo(uid, body.profile);
      const bundle = await loadOrCreateFarmFromMongo(uid);
      return NextResponse.json(bundle);
    }

    const bundle = await loadOrCreateFarmFromMongo(uid, {
      name: body.name,
      email: body.email,
      photoUrl: body.photoUrl,
    });
    return NextResponse.json(bundle);
  } catch (err) {
    console.error('POST /api/farm failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to initialize farm data in database.' },
      { status: 500 }
    );
  }
}

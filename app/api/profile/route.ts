import { NextResponse } from 'next/server';
import { getProfileFromMongo, upsertProfileInMongo } from '@/lib/mongodb-service';
import type { FarmerProfile } from '@/types/krishi';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    if (!uid) {
      return NextResponse.json({ error: 'Missing uid query parameter.' }, { status: 400 });
    }

    const profile = await getProfileFromMongo(uid);
    return NextResponse.json({ profile });
  } catch (err) {
    console.error('GET /api/profile failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load profile from database.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      uid?: string;
      patch?: Partial<FarmerProfile>;
    };

    const uid = body.uid?.trim();
    if (!uid || !body.patch) {
      return NextResponse.json({ error: 'Missing uid or profile patch.' }, { status: 400 });
    }

    const profile = await upsertProfileInMongo(uid, body.patch);
    return NextResponse.json({ profile });
  } catch (err) {
    console.error('PATCH /api/profile failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save profile to database.' },
      { status: 500 }
    );
  }
}

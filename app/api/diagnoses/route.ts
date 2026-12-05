import { NextResponse } from 'next/server';
import {
  deleteDiagnosisInMongo,
  getDiagnosesFromMongo,
  upsertDiagnosisInMongo,
} from '@/lib/mongodb-service';
import type { DiagnosisReport } from '@/types/krishi';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    if (!uid) {
      return NextResponse.json({ error: 'Missing uid query parameter.' }, { status: 400 });
    }
    const diagnoses = await getDiagnosesFromMongo(uid);
    return NextResponse.json({ diagnoses });
  } catch (err) {
    console.error('GET /api/diagnoses failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load diagnosis reports.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { uid?: string; report?: DiagnosisReport };
    if (!body.uid?.trim() || !body.report?.id) {
      return NextResponse.json({ error: 'Missing uid or diagnosis report.' }, { status: 400 });
    }
    await upsertDiagnosisInMongo(body.uid.trim(), body.report);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PUT /api/diagnoses failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save diagnosis.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    const reportId = searchParams.get('reportId')?.trim();
    if (!uid || !reportId) {
      return NextResponse.json({ error: 'Missing uid or reportId.' }, { status: 400 });
    }
    await deleteDiagnosisInMongo(uid, reportId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/diagnoses failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete diagnosis.' },
      { status: 500 }
    );
  }
}

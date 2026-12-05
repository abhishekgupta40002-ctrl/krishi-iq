import { NextResponse } from 'next/server';
import {
  getChatFromMongo,
  mergeChatMessagesInMongo,
  upsertChatInMongo,
} from '@/lib/mongodb-service';
import type { ChatMessage } from '@/types/krishi';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid')?.trim();
    const cropId = searchParams.get('cropId')?.trim();

    if (!uid || !cropId) {
      return NextResponse.json(
        { error: 'Missing uid or cropId query parameter.' },
        { status: 400 }
      );
    }

    const messages = await getChatFromMongo(uid, cropId);
    return NextResponse.json({ messages });
  } catch (err) {
    console.error('GET /api/chats failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load chat history.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as {
      uid?: string;
      cropId?: string;
      messages?: ChatMessage[];
      replace?: boolean;
    };
    if (!body.uid?.trim() || !body.cropId?.trim() || !Array.isArray(body.messages)) {
      return NextResponse.json({ error: 'Missing uid, cropId, or messages.' }, { status: 400 });
    }

    const uid = body.uid.trim();
    const cropId = body.cropId.trim();

    if (body.replace) {
      await upsertChatInMongo(uid, cropId, body.messages);
      return NextResponse.json({ ok: true, messages: body.messages });
    }

    const messages = await mergeChatMessagesInMongo(uid, cropId, body.messages);
    return NextResponse.json({ ok: true, messages });
  } catch (err) {
    console.error('PUT /api/chats failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save chat history.' },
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
      return NextResponse.json(
        { error: 'Missing uid or cropId query parameter.' },
        { status: 400 }
      );
    }

    await upsertChatInMongo(uid, cropId, []);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/chats failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to reset chat history.' },
      { status: 500 }
    );
  }
}

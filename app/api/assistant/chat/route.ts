import { NextResponse } from 'next/server';
import { applyCropTimelineUpdate } from '@/lib/crop-timeline';
import {
  type AssistantContextPayload,
  resetCropAssistantThread,
  streamCropAssistantTurn,
} from '@/lib/langgraph-crop-assistant';
import { isMongoConfigured } from '@/lib/mongodb';
import {
  mergeChatMessagesInMongo,
  upsertChatInMongo,
  upsertCropInMongo,
} from '@/lib/mongodb-service';
import { createId, getCurrentTimeLabel } from '@/lib/utils';
import type { ChatMessage, Crop, Language } from '@/types/krishi';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

interface AssistantChatRequestBody {
  threadId?: string;
  question?: string;
  imageDataUrl?: string | null;
  crop?: Crop;
  profile?: AssistantContextPayload['profile'];
  weather?: AssistantContextPayload['weather'];
  diagnoses?: AssistantContextPayload['diagnoses'];
  alerts?: AssistantContextPayload['alerts'];
  todayIso?: string;
  language?: Language;
  requestedModel?: string;
  uid?: string;
  history?: AssistantContextPayload['history'];
  userMessage?: ChatMessage;
  assistantMessageId?: string;
  assistantTimestamp?: string;
}

function validateImageDataUrl(dataUrl: string): boolean {
  const match = dataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return false;
  const base64Data = match[1];
  const padding = base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0;
  const decodedBytes = Math.floor((base64Data.length * 3) / 4) - padding;
  return decodedBytes <= MAX_IMAGE_BYTES;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AssistantChatRequestBody;
    const question = (body.question ?? '').trim();
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : null;

    if (!body.crop || !body.crop.id) {
      return NextResponse.json({ error: 'Crop context is required.' }, { status: 400 });
    }

    if (!question && !imageDataUrl) {
      return NextResponse.json(
        { error: 'Please enter a question or attach a crop photo.' },
        { status: 400 }
      );
    }

    if (imageDataUrl && !validateImageDataUrl(imageDataUrl)) {
      return NextResponse.json(
        { error: 'Invalid or oversized image. Please attach a JPEG, PNG, or WebP under 2 MB.' },
        { status: 400 }
      );
    }

    const uid = body.uid?.trim() || undefined;
    const crop = body.crop;
    const threadId = (body.threadId || `${uid || 'guest'}__${crop.id}`).trim();
    const language: Language = body.language === 'hi' ? 'hi' : 'en';

    const userMsgRecord: ChatMessage = body.userMessage?.id
      ? body.userMessage
      : {
          id: createId('user'),
          role: 'user',
          content:
            question ||
            (language === 'hi'
              ? 'कृपया मेरी फसल की इस फोटो की जांच करें।'
              : 'Please review this photo of my crop.'),
          timestamp: getCurrentTimeLabel(),
          imageUrl: imageDataUrl ?? undefined,
        };

    const assistantMsgId = body.assistantMessageId?.trim() || createId('ai');
    const assistantTimestamp = body.assistantTimestamp?.trim() || getCurrentTimeLabel();
    const canPersistMongo = Boolean(uid && isMongoConfigured());

    const context: AssistantContextPayload = {
      uid,
      crop,
      profile: body.profile,
      weather: body.weather,
      diagnoses: Array.isArray(body.diagnoses) ? body.diagnoses : [],
      alerts: Array.isArray(body.alerts) ? body.alerts : [],
      todayIso: body.todayIso,
      language,
      requestedModel: body.requestedModel,
      history: Array.isArray(body.history) ? body.history : [],
    };

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (data: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };

        let accumulatedContent = '';
        let persistedDraft = false;
        let persistedFinal = false;

        if (canPersistMongo && uid) {
          await mergeChatMessagesInMongo(uid, crop.id, [userMsgRecord]).catch((err) => {
            console.error('Failed to persist user message before stream:', err);
          });
        }

        try {
          for await (const event of streamCropAssistantTurn({
            threadId,
            question,
            imageDataUrl,
            context,
            signal: request.signal,
          })) {
            if (event.type === 'delta' && event.text) {
              accumulatedContent += event.text;
            } else if (event.type === 'answer_done' && event.payload) {
              if (canPersistMongo && uid) {
                const draftMessage: ChatMessage = {
                  id: assistantMsgId,
                  role: 'assistant',
                  content: event.payload.content,
                  timestamp: assistantTimestamp,
                  suggestedActions: event.payload.suggestedActions,
                  modelUsed: event.payload.modelUsed,
                  tokenUsage: event.payload.tokenUsage,
                };
                await mergeChatMessagesInMongo(uid, crop.id, [userMsgRecord, draftMessage]).catch(
                  (err) => console.error('Failed to persist draft AI reply:', err)
                );
                persistedDraft = true;
              }
            } else if (event.type === 'final' && event.payload) {
              if (canPersistMongo && uid) {
                if (event.payload.timelineUpdate) {
                  const patch = applyCropTimelineUpdate(crop, {
                    targetStageId: event.payload.timelineUpdate.targetStageId,
                    stageProgressPercent: event.payload.timelineUpdate.stageProgressPercent,
                    estimatedHarvestDate: event.payload.timelineUpdate.estimatedHarvestDate,
                    nextActivity: event.payload.timelineUpdate.nextActivity,
                    reason: event.payload.timelineUpdate.reason,
                    todayIso: body.todayIso,
                    source: 'ai',
                  });
                  await upsertCropInMongo(uid, { ...crop, ...patch }).catch((err) => {
                    console.error('Failed to persist AI timeline update to crop:', err);
                  });
                }

                const finalMessage: ChatMessage = {
                  id: assistantMsgId,
                  role: 'assistant',
                  content: event.payload.content,
                  timestamp: assistantTimestamp,
                  structured: event.payload.structured,
                  followUps: event.payload.followUps,
                  suggestedActions: event.payload.suggestedActions,
                  modelUsed: event.payload.modelUsed,
                  tokenUsage: event.payload.tokenUsage,
                };
                await mergeChatMessagesInMongo(uid, crop.id, [userMsgRecord, finalMessage]).catch(
                  (err) => console.error('Failed to persist final AI reply:', err)
                );
                persistedFinal = true;
              }
            }

            if (request.signal.aborted) break;
            sendEvent(event);
          }
        } catch (err) {
          console.error('LangGraph stream error in POST /api/assistant/chat:', err);
          if (!request.signal.aborted) {
            sendEvent({
              type: 'error',
              error:
                err instanceof Error
                  ? err.message
                  : 'Unable to reach Gemini Flash Lite right now.',
            });
          }
        } finally {
          if (
            canPersistMongo &&
            uid &&
            !persistedFinal &&
            !persistedDraft &&
            accumulatedContent.trim()
          ) {
            const partialMsg: ChatMessage = {
              id: assistantMsgId,
              role: 'assistant',
              content: accumulatedContent.trim(),
              timestamp: assistantTimestamp,
              modelUsed: body.requestedModel,
            };
            await mergeChatMessagesInMongo(uid, crop.id, [userMsgRecord, partialMsg]).catch(
              (err) => console.error('Failed to persist partial AI reply:', err)
            );
          }
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    console.error('POST /api/assistant/chat failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid assistant request.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const threadId = searchParams.get('threadId')?.trim();
    const uid = searchParams.get('uid')?.trim();
    const cropId = searchParams.get('cropId')?.trim();

    if (!threadId && !(uid && cropId)) {
      return NextResponse.json(
        { error: 'Missing threadId or uid/cropId query parameter.' },
        { status: 400 }
      );
    }

    const effectiveThreadId = threadId || `${uid}__${cropId}`;
    await resetCropAssistantThread(effectiveThreadId);

    if (uid && cropId && isMongoConfigured()) {
      await upsertChatInMongo(uid, cropId, []);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/assistant/chat failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to reset assistant thread.' },
      { status: 500 }
    );
  }
}

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ChatMessage } from '@/types/krishi';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return 'Not set';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function daysBetween(startIso: string, referenceIso: string): number {
  const start = new Date(`${startIso}T00:00:00`).getTime();
  const ref = new Date(`${referenceIso}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(ref)) return 0;
  return Math.max(0, Math.round((ref - start) / (1000 * 60 * 60 * 24)));
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getGreetingPeriod(): 'morning' | 'afternoon' | 'evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export function formatLiveDisplayDate(lang: 'en' | 'hi'): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());
}

export function mergeChatMessageLists(
  existing: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] {
  const merged = [...existing];
  const indexById = new Map<string, number>();
  merged.forEach((m, idx) => {
    if (m.id) indexById.set(m.id, idx);
  });

  for (const msg of incoming) {
    if (!msg?.id) continue;
    const foundIdx = indexById.get(msg.id);
    if (foundIdx !== undefined) {
      const prev = merged[foundIdx];
      merged[foundIdx] = {
        ...prev,
        ...msg,
        content:
          msg.content && msg.content.length >= (prev.content?.length ?? 0)
            ? msg.content
            : prev.content || msg.content,
        structured: msg.structured ?? prev.structured,
        followUps: msg.followUps?.length ? msg.followUps : prev.followUps,
        suggestedActions: msg.suggestedActions?.length
          ? msg.suggestedActions
          : prev.suggestedActions,
        tokenUsage: msg.tokenUsage?.totalTokens ? msg.tokenUsage : prev.tokenUsage,
      };
    } else {
      indexById.set(msg.id, merged.length);
      merged.push(msg);
    }
  }

  return merged;
}

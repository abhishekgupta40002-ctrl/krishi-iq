'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  Check,
  Copy,
  Cpu,
  GitBranch,
  Sparkles,
} from 'lucide-react';
import { SafeImage } from '@/components/safe-image';
import { cn } from '@/lib/utils';
import type { AssistantSuggestedAction, ChatMessage } from '@/types/krishi';

function renderRichText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} className="h-2" />;
    }

    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((seg, idx) => {
      if (seg.startsWith('**') && seg.endsWith('**')) {
        return (
          <strong key={idx} className="font-bold text-[#14281D]">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{seg}</span>;
    });

    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      return (
        <p key={i} className="pt-1 text-sm font-extrabold text-[#14532D]">
          {trimmed.replace(/^#{2,3}\s+/, '')}
        </p>
      );
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
      const cleanLine = line.replace(/^\s*(?:[-*]|\d+\.)\s+/, '');
      const bulletParts = cleanLine.split(/(\*\*[^*]+\*\*)/g).map((seg, idx) => {
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return (
            <strong key={idx} className="font-bold text-[#14281D]">
              {seg.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{seg}</span>;
      });
      return (
        <div key={i} className="flex items-start gap-2 pl-1">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]" />
          <p className="text-sm leading-relaxed">{bulletParts}</p>
        </div>
      );
    }

    return (
      <p key={i} className="text-sm leading-relaxed">
        {parts}
      </p>
    );
  });
}

export function AIChatMessage({
  message,
  onFollowUp,
  onApplyAction,
}: {
  message: ChatMessage;
  onFollowUp?: (question: string) => void;
  onApplyAction?: (messageId: string, action: AssistantSuggestedAction) => void;
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] space-y-2 rounded-3xl rounded-tr-md bg-[#15803D] px-4 py-3 text-white shadow-sm sm:max-w-[75%]">
          {message.imageUrl ? (
            <div className="relative h-44 w-60 overflow-hidden rounded-2xl border border-white/20">
              <SafeImage
                src={message.imageUrl}
                alt="Attached crop photo"
                fill
                className="object-cover"
              />
            </div>
          ) : null}
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
          <p className="text-right text-[10px] text-white/75">{message.timestamp}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 sm:gap-3">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#15803D] to-[#14532D] text-white shadow-xs">
        <Sparkles className="h-4 w-4" />
      </div>

      <div className="min-w-0 max-w-[90%] space-y-2.5 sm:max-w-[84%]">
        <div className="rounded-3xl rounded-tl-md border border-[#DCEAD8] bg-white px-4 py-3.5 text-[#253C2E] shadow-2xs sm:px-5 sm:py-4">
          <div className="space-y-1.5">{renderRichText(message.content)}</div>

          {message.structured ? (
            <div className="mt-3.5 space-y-2 rounded-2xl border border-[#DCFCE7] bg-[#F5FAF3] p-3.5">
              {message.structured.summary ? (
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">
                  {message.structured.summary}
                </p>
              ) : null}
              {message.structured.actions?.length ? (
                <ul className="space-y-1.5">
                  {message.structured.actions.map((act, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs font-medium text-[#14532D]"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {message.structured.caution ? (
                <p className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{message.structured.caution}</span>
                </p>
              ) : null}
            </div>
          ) : null}

          {message.suggestedActions?.length ? (
            <div className="mt-3 space-y-2">
              {message.suggestedActions.map((act) => (
                <div
                  key={act.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#CBE2C8] bg-[#F7FBF5] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                      {act.type === 'timeline' ? (
                        <GitBranch className="h-4 w-4" />
                      ) : (
                        <CalendarCheck className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#14281D]">{act.title}</p>
                      <p className="truncate text-[11px] text-[#52665A]">
                        {act.type === 'timeline'
                          ? act.description ||
                            `Growth Timeline Updated${act.date ? ` · Est. harvest ${act.date}` : ''}`
                          : `Crop Log · ${act.category || 'activity'} · ${act.date || ''}`}
                      </p>
                    </div>
                  </div>

                  {onApplyAction ? (
                    <button
                      type="button"
                      disabled={Boolean(act.applied)}
                      onClick={() => onApplyAction(message.id, act)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                        act.applied
                          ? 'bg-[#DCFCE7] text-[#14532D] cursor-default'
                          : 'bg-[#15803D] text-white hover:bg-[#14532D]'
                      )}
                    >
                      {act.applied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{act.type === 'timeline' ? 'Timeline Updated' : 'Saved'}</span>
                        </>
                      ) : (
                        <span>
                          {act.type === 'timeline' ? 'Apply Timeline' : '+ Log Activity'}
                        </span>
                      )}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F5EE] pt-2 text-[11px] text-[#6D8275]">
            <div className="flex flex-wrap items-center gap-2">
              <span>{message.timestamp}</span>
              {message.modelUsed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F8F1] px-2 py-0.5 text-[10px] font-semibold text-[#355241]">
                  <Cpu className="h-2.5 w-2.5 text-[#15803D]" />
                  {message.modelUsed}
                  {message.tokenUsage?.totalTokens
                    ? ` · ${message.tokenUsage.totalTokens} tok`
                    : ''}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-[#42594B] transition-colors hover:bg-[#F3F8F1] hover:text-[#14532D] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {message.followUps?.length && onFollowUp ? (
          <div className="flex flex-wrap gap-1.5">
            {message.followUps.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onFollowUp(q)}
                className={cn(
                  'rounded-full border border-[#CBE2C8] bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] transition-all hover:border-[#15803D] hover:bg-[#DCFCE7]/50 cursor-pointer'
                )}
              >
                {q}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

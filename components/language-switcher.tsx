'use client';

import { Languages } from 'lucide-react';
import { useKrishi } from '@/context/krishi-context';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { language, setLanguage, showToast } = useKrishi();

  const toggle = (next: 'en' | 'hi') => {
    if (next === language) return;
    setLanguage(next);
    showToast(
      next === 'hi' ? 'भाषा हिंदी में बदली गई' : 'Language switched to English',
      undefined,
      'info'
    );
  };

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cn(
        'inline-flex items-center rounded-xl border border-[#DCE6DA] bg-[#F3F8F1] p-0.5',
        className
      )}
    >
      {!compact ? (
        <Languages className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#52665A] sm:block" />
      ) : null}
      <button
        type="button"
        onClick={() => toggle('en')}
        className={cn(
          'rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer',
          language === 'en'
            ? 'bg-white text-[#14532D] shadow-xs'
            : 'text-[#52665A] hover:text-[#14281D]'
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => toggle('hi')}
        className={cn(
          'rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer',
          language === 'hi'
            ? 'bg-white text-[#14532D] shadow-xs'
            : 'text-[#52665A] hover:text-[#14281D]'
        )}
      >
        हिंदी
      </button>
    </div>
  );
}

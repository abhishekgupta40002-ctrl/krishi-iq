'use client';

import { useKrishi } from '@/context/krishi-context';

export function T({ en, hi }: { en: string; hi: string }) {
  const { language } = useKrishi();
  return <>{language === 'hi' ? hi : en}</>;
}

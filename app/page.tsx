'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { KrishiLogo } from '@/components/krishi-logo';
import { useKrishi } from '@/context/krishi-context';

export default function HomePage() {
  const router = useRouter();
  const { hydrated, isAuthenticated } = useKrishi();

  useEffect(() => {
    if (!hydrated) return;
    router.replace(isAuthenticated ? '/dashboard' : '/login');
  }, [hydrated, isAuthenticated, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAF5] px-6 text-center">
      <div className="animate-pulse">
        <KrishiLogo size="lg" />
      </div>
      <p className="mt-4 text-sm font-semibold text-[#52665A]">
        Loading your farm companion...
      </p>
    </div>
  );
}

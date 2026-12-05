'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  LayoutDashboard,
  ScanLine,
  ShieldCheck,
  Sprout,
  UserCheck,
} from 'lucide-react';
import { T } from '@/components/home/bilingual-text';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useKrishi } from '@/context/krishi-context';
import { cn } from '@/lib/utils';

export function HomeHeaderActions() {
  const { hydrated, isAuthenticated, profile } = useKrishi();
  const signedIn = hydrated && isAuthenticated;

  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
      <LanguageSwitcher compact />
      <Link
        href={signedIn ? '/dashboard' : '/login'}
        className={cn(
          'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold shadow-xs transition-all active:scale-[0.98] sm:h-10 sm:px-4 sm:text-sm',
          signedIn
            ? 'bg-[#15803D] text-white hover:bg-[#14532D]'
            : 'bg-[#14532D] text-white hover:bg-[#15803D]'
        )}
      >
        {signedIn ? (
          <>
            <LayoutDashboard className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="max-w-[110px] truncate sm:max-w-none">
              <T en="Dashboard" hi="डैशबोर्ड" />
            </span>
          </>
        ) : (
          <>
            <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#86EFAC]" />
            <span>
              <T en="Sign In" hi="साइन इन" />
            </span>
          </>
        )}
      </Link>
      {signedIn && profile.name ? (
        <Link
          href="/profile"
          aria-label="Farmer profile"
          className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#DCFCE7] text-xs font-extrabold text-[#14532D] ring-1 ring-[#BBF7D0] transition-transform hover:scale-105 lg:inline-flex"
        >
          {profile.avatarInitials}
        </Link>
      ) : null}
    </div>
  );
}

export function HomeHeroActions() {
  const { hydrated, isAuthenticated } = useKrishi();
  const signedIn = hydrated && isAuthenticated;

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
      <Link
        href={signedIn ? '/dashboard' : '/login'}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-[#15803D]/20 transition-all hover:bg-[#14532D] active:scale-[0.99] sm:px-6 sm:text-base"
      >
        {signedIn ? (
          <>
            <UserCheck className="h-4.5 w-4.5 shrink-0" />
            <span>
              <T en="Open My Farm Dashboard" hi="मेरा फ़ार्म डैशबोर्ड खोलें" />
            </span>
            <ArrowRight className="h-4.5 w-4.5 shrink-0" />
          </>
        ) : (
          <>
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-amber-300" />
            <span>
              <T en="Start Free with Google" hi="Google से निःशुल्क शुरू करें" />
            </span>
            <ArrowRight className="h-4.5 w-4.5 shrink-0" />
          </>
        )}
      </Link>

      <a
        href="#features"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-[#CFE0CC] bg-white px-5 py-3 text-sm font-bold text-[#14532D] shadow-xs transition-all hover:border-[#15803D] hover:bg-[#F3F8F1] active:scale-[0.99] sm:text-base"
      >
        <Compass className="h-4.5 w-4.5 shrink-0 text-[#15803D]" />
        <span>
          <T en="Explore All Features" hi="सभी सुविधाएं देखें" />
        </span>
      </a>
    </div>
  );
}

export function HomeSmartRouteLink({
  targetHref,
  className,
  children,
}: {
  targetHref: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { hydrated, isAuthenticated } = useKrishi();
  const resolvedHref = hydrated && isAuthenticated ? targetHref : '/login';

  return (
    <Link href={resolvedHref} className={className}>
      {children}
    </Link>
  );
}

export function HomeMobileDock() {
  const { hydrated, isAuthenticated } = useKrishi();
  const signedIn = hydrated && isAuthenticated;

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DCE6DA] bg-white/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-2 px-3">
        <a
          href="#features"
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-[#42594B] active:bg-[#F3F8F1]"
        >
          <LayoutDashboard className="h-4 w-4 text-[#15803D]" />
          <span>
            <T en="Modules" hi="मॉड्यूल" />
          </span>
        </a>
        <a
          href="#crops"
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-[#42594B] active:bg-[#F3F8F1]"
        >
          <Sprout className="h-4 w-4 text-[#15803D]" />
          <span>
            <T en="10 Crops" hi="10 फसलें" />
          </span>
        </a>
        <a
          href="#technology"
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-[#42594B] active:bg-[#F3F8F1]"
        >
          <ScanLine className="h-4 w-4 text-[#D97706]" />
          <span>
            <T en="AI Tech" hi="AI तकनीक" />
          </span>
        </a>
        <Link
          href={signedIn ? '/dashboard' : '/login'}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-extrabold text-white shadow-sm active:scale-[0.98]"
        >
          <span>{signedIn ? <T en="Dashboard" hi="डैशबोर्ड" /> : <T en="Sign In" hi="साइन इन" />}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </nav>
  );
}

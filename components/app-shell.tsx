'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bell, Loader2, LogOut, Settings, ShieldCheck, User } from 'lucide-react';
import { BottomNavigation } from '@/components/bottom-navigation';
import { DesktopSidebar } from '@/components/desktop-sidebar';
import { KrishiLogo } from '@/components/krishi-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useKrishi } from '@/context/krishi-context';

interface AppShellProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  headerRight?: React.ReactNode;
  hideBottomNav?: boolean;
  fullScreen?: boolean;
  allowGuest?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  backHref,
  headerRight,
  hideBottomNav = false,
  fullScreen = false,
  allowGuest = false,
  children,
}: AppShellProps) {
  const router = useRouter();
  const {
    hydrated,
    isAuthenticated,
    language,
    copy,
    profile,
    alertCounts,
    unreadAlertsCount,
    logout,
    showToast,
  } = useKrishi();

  useEffect(() => {
    if (hydrated && !isAuthenticated && !allowGuest) {
      router.replace('/login');
    }
  }, [allowGuest, hydrated, isAuthenticated, router]);

  const handleSignOut = () => {
    logout();
    showToast('Signed out', 'See you again on the farm!', 'info');
    router.push('/login');
  };

  if (!allowGuest && (!hydrated || !isAuthenticated)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F8FAF5] px-6 text-center text-[#14281D]">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-[#DCE6DA] bg-white px-8 py-7 shadow-sm">
          <KrishiLogo size="md" />
          <div className="flex items-center gap-2 text-sm font-bold text-[#355241]">
            <Loader2 className="h-4 w-4 animate-spin text-[#15803D]" />
            <span>
              {!hydrated
                ? language === 'hi'
                  ? 'लॉगिन सत्र की जांच हो रही है...'
                  : 'Verifying your session...'
                : language === 'hi'
                  ? 'लॉगिन पेज पर जा रहे हैं...'
                  : 'Redirecting to sign in...'}
            </span>
          </div>
          {hydrated && !isAuthenticated ? (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#14532D]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{copy.login.signIn}</span>
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        fullScreen
          ? 'flex h-dvh w-full flex-col overflow-hidden bg-[#F8FAF5] text-[#14281D]'
          : 'min-h-screen bg-[#F8FAF5] text-[#14281D]'
      }
    >
      {!fullScreen ? <DesktopSidebar /> : null}

      <div
        className={
          fullScreen
            ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
            : 'flex min-h-screen flex-col md:pl-64 lg:pl-72'
        }
      >
        <header className="sticky top-0 z-30 shrink-0 border-b border-[#E2EAE0] bg-white/95 backdrop-blur-md">
          <div
            className={
              fullScreen
                ? 'flex h-14 w-full items-center justify-between gap-3 px-3 sm:h-15 sm:px-5'
                : 'mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6'
            }
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {backHref ? (
                <Link
                  href={backHref}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6DA] bg-white text-[#14532D] transition-colors hover:bg-[#F3F8F1]"
                  aria-label="Go back"
                >
                  <ArrowLeft className="h-4.5 w-4.5" />
                </Link>
              ) : (
                <div className="md:hidden">
                  <KrishiLogo size="sm" showText={false} />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-base font-extrabold tracking-tight text-[#14281D] sm:text-lg">
                    {title}
                  </h1>
                  <span className="hidden rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#14532D] sm:inline-flex md:hidden">
                    KrishiIQ
                  </span>
                </div>
                {subtitle ? (
                  <p className="truncate text-xs text-[#52665A]">{subtitle}</p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {headerRight}
              <LanguageSwitcher compact />

              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Farmer profile menu"
                      className="relative flex h-9.5 w-9.5 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#15803D] to-[#14532D] text-xs font-bold text-white shadow-xs ring-2 ring-[#DCFCE7] transition-transform hover:scale-105 focus:outline-none focus:ring-[#15803D] cursor-pointer"
                    >
                      {profile.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.photoUrl}
                          alt={profile.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        profile.avatarInitials
                      )}
                      {unreadAlertsCount > 0 ? (
                        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500" />
                      ) : null}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-bold text-[#14281D]">{profile.name}</p>
                      <p className="truncate text-xs text-[#52665A]">
                        {profile.village}, {profile.district}
                      </p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => router.push('/profile')}>
                      <User className="h-4 w-4 text-[#15803D]" />
                      <span>{copy.nav.profile}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => router.push('/alerts')}>
                      <Bell className="h-4 w-4 text-amber-600" />
                      <span className="flex-1">{copy.nav.alerts}</span>
                      {alertCounts.total > 0 ? (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          {alertCounts.total}
                        </span>
                      ) : null}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => router.push('/profile#preferences')}>
                      <Settings className="h-4 w-4 text-[#52665A]" />
                      <span>Preferences</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={handleSignOut}
                      className="text-red-700 focus:bg-red-50 focus:text-red-800"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{copy.nav.signOut}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-xl border border-[#DCE6DA] bg-white px-3 text-xs font-bold text-[#14532D] transition-colors hover:border-[#15803D] hover:bg-[#F3F8F1]"
                >
                  {copy.login.signIn}
                </Link>
              )}
            </div>
          </div>
        </header>

        <main
          className={
            fullScreen
              ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden'
              : hideBottomNav
                ? 'mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-6'
                : 'mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 md:pb-10'
          }
        >
          {children}
        </main>
      </div>

      {!hideBottomNav && !fullScreen ? <BottomNavigation /> : null}
    </div>
  );
}

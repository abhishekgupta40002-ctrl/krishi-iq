'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  ChevronRight,
  Cloud,
  LayoutDashboard,
  MapPin,
  ScanLine,
  Sprout,
} from 'lucide-react';
import { KrishiLogo } from '@/components/krishi-logo';
import { useKrishi } from '@/context/krishi-context';
import { cn } from '@/lib/utils';

export function DesktopSidebar() {
  const pathname = usePathname();
  const {
    copy,
    profile,
    alertCounts,
    activeCrops,
    dbStatus,
    uid,
    isAuthenticated,
  } = useKrishi();

  const items = [
    {
      href: '/dashboard',
      label: copy.nav.dashboard,
      icon: LayoutDashboard,
      active: pathname === '/dashboard' || pathname.startsWith('/dashboard/'),
      badge: undefined,
      isAlert: false,
    },
    {
      href: '/my-crops',
      label: copy.nav.myCrops,
      icon: Sprout,
      active: pathname === '/my-crops' || pathname.startsWith('/my-crops/'),
      badge: isAuthenticated && activeCrops.length > 0 ? `${activeCrops.length}` : undefined,
      isAlert: false,
    },
    {
      href: '/diagnosis',
      label: copy.nav.diagnosis,
      icon: ScanLine,
      active: pathname.startsWith('/diagnosis'),
      badge: undefined,
      isAlert: false,
    },
    {
      href: '/alerts',
      label: copy.nav.alerts,
      icon: Bell,
      active: pathname.startsWith('/alerts'),
      badge: alertCounts.total > 0 ? `${alertCounts.total}` : undefined,
      isAlert: true,
    },
  ];

  return (
    <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-64 lg:w-72 md:flex-col border-r border-[#E2EAE0] bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#EEF3EC] px-5">
        <Link href="/dashboard" className="focus:outline-none">
          <KrishiLogo size="md" />
        </Link>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold',
            uid && dbStatus === 'synced'
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#14532D]'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          )}
        >
          <Cloud className="h-3 w-3" />
          <span>{uid && dbStatus === 'synced' ? 'DB Synced' : isAuthenticated ? 'Local Sync' : 'Guest Mode'}</span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-5">
        <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-wider text-[#6D8275]">
          Farm Companion
        </p>
        <nav aria-label="Desktop Navigation" className="space-y-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'group flex items-center justify-between rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all',
                  item.active
                    ? 'bg-[#DCFCE7] text-[#14532D] shadow-xs'
                    : 'text-[#42594B] hover:bg-[#F3F8F1] hover:text-[#14281D]'
                )}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl transition-colors',
                      item.active
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#F3F8F1] text-[#15803D] group-hover:bg-[#E2F5E7]'
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-bold',
                      item.isAlert
                        ? 'bg-amber-500 text-white'
                        : item.active
                          ? 'bg-white text-[#14532D]'
                          : 'bg-[#EFF4EC] text-[#42594B]'
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {isAuthenticated ? (
          <div className="mt-6 rounded-2xl border border-[#DCEAD8] bg-gradient-to-br from-[#F4FAF2] to-[#FEF9EC] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#14532D]">
              <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
              <span>
                {profile.village}, {profile.district}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52665A]">
              Farm profile synced · Check crop advisories and field alerts regularly.
            </p>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-[#DCEAD8] bg-[#F6FAF4] p-4">
            <p className="text-xs font-bold text-[#14532D]">Sign in to sync your farm</p>
            <p className="mt-1 text-xs leading-relaxed text-[#52665A]">
              Connect Google sign-in to link scans with your fields and MongoDB history.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-[#EEF3EC] p-3.5">
        {isAuthenticated ? (
          <Link
            href="/profile"
            className={cn(
              'flex items-center justify-between rounded-2xl p-2.5 transition-colors',
              pathname.startsWith('/profile') ? 'bg-[#DCFCE7]' : 'hover:bg-[#F3F8F1]'
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#15803D] to-[#14532D] text-sm font-bold text-white">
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
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#14281D]">{profile.name}</p>
                <p className="truncate text-xs text-[#52665A]">
                  {profile.village}, {profile.district}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6D8275]" />
          </Link>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-between rounded-2xl border border-[#DCE6DA] bg-[#FAFDF9] px-3.5 py-2.5 text-xs font-bold text-[#14532D] transition-colors hover:border-[#15803D] hover:bg-[#DCFCE7]/50"
          >
            <span>Sign in with Google</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6D8275]" />
          </Link>
        )}
      </div>
    </aside>
  );
}

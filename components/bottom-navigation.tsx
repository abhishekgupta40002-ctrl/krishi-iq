'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, LayoutDashboard, ScanLine, Sprout } from 'lucide-react';
import { useKrishi } from '@/context/krishi-context';
import { cn } from '@/lib/utils';

export function BottomNavigation() {
  const pathname = usePathname();
  const { copy, alertCounts } = useKrishi();

  const items = [
    {
      href: '/dashboard',
      label: copy.nav.dashboard,
      icon: LayoutDashboard,
      active: pathname === '/dashboard' || pathname.startsWith('/dashboard/'),
      badge: 0,
      badgeTone: 'green' as const,
    },
    {
      href: '/my-crops',
      label: copy.nav.myCrops,
      icon: Sprout,
      active: pathname === '/my-crops' || pathname.startsWith('/my-crops/'),
      badge: 0,
      badgeTone: 'green' as const,
    },
    {
      href: '/diagnosis',
      label: copy.nav.diagnosis,
      icon: ScanLine,
      active: pathname.startsWith('/diagnosis'),
      badge: 0,
      badgeTone: 'green' as const,
    },
    {
      href: '/alerts',
      label: copy.nav.alerts,
      icon: Bell,
      active: pathname.startsWith('/alerts'),
      badge: alertCounts.total,
      badgeTone: 'amber' as const,
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DCE6DA] bg-white/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid min-h-16 max-w-lg grid-cols-4 items-center px-1 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 transition-colors',
                item.active ? 'text-[#15803D]' : 'text-[#52665A] hover:text-[#14281D]'
              )}
            >
              <span
                className={cn(
                  'relative flex h-8 w-11 items-center justify-center rounded-full transition-all',
                  item.active ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-transparent'
                )}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={item.active ? 2.4 : 2} />
                {item.badge > 0 ? (
                  <span
                    className={cn(
                      'absolute -top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white shadow-xs',
                      item.badgeTone === 'amber' ? 'bg-amber-500' : 'bg-[#15803D]'
                    )}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  'text-center text-[9.5px] leading-[1.15]',
                  item.active ? 'font-bold text-[#14532D]' : 'font-medium'
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CropHealthStatus } from '@/types/krishi';

const HEALTH_MAP: Record<
  CropHealthStatus,
  {
    label: string;
    labelHi: string;
    bg: string;
    icon: typeof CheckCircle2;
  }
> = {
  healthy: {
    label: 'Healthy',
    labelHi: 'स्वस्थ',
    bg: 'bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]',
    icon: CheckCircle2,
  },
  attention: {
    label: 'Needs Attention',
    labelHi: 'ध्यान दें',
    bg: 'bg-amber-100 text-amber-900 border-amber-200',
    icon: AlertTriangle,
  },
  risk: {
    label: 'High Watch',
    labelHi: 'उच्च सतर्कता',
    bg: 'bg-red-100 text-red-800 border-red-200',
    icon: ShieldAlert,
  },
};

export function CropHealthBadge({
  status,
  language = 'en',
  className,
}: {
  status: CropHealthStatus;
  language?: 'en' | 'hi';
  className?: string;
}) {
  const cfg = HEALTH_MAP[status] ?? HEALTH_MAP.healthy;
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
        cfg.bg,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{language === 'hi' ? cfg.labelHi : cfg.label}</span>
    </span>
  );
}

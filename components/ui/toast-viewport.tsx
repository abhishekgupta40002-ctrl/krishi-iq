'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useKrishi } from '@/context/krishi-context';
import { cn } from '@/lib/utils';

export function ToastViewport() {
  const { toasts, dismissToast } = useKrishi();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 left-4 right-4 z-[70] flex flex-col items-center gap-2 sm:bottom-6 sm:left-auto sm:right-6 sm:w-96 sm:items-end"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'pointer-events-auto flex w-full items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm',
              toast.variant === 'warning'
                ? 'border-amber-200 bg-amber-50/95 text-amber-950'
                : toast.variant === 'info'
                  ? 'border-sky-200 bg-sky-50/95 text-sky-950'
                  : 'border-[#BBF7D0] bg-white/95 text-[#14281D]'
            )}
          >
            {toast.variant === 'warning' ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            ) : toast.variant === 'info' ? (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
            )}
            <div className="flex-1 text-sm">
              <p className="font-semibold">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs opacity-80">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

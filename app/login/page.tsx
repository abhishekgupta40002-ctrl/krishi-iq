'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { KrishiLogo } from '@/components/krishi-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { SafeImage } from '@/components/safe-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useKrishi } from '@/context/krishi-context';
import { signInWithGoogle } from '@/lib/firebase';

function formatFirebaseAuthError(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = String((err as { code?: string }).code ?? '');
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed before completing. Please try again.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    }
    if (code === 'auth/configuration-not-found') {
      return 'Firebase Authentication is not activated yet for project agri-tech-bbcd9. Open Firebase Console → Authentication → Get started → Sign-in method → Enable Google.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Google Sign-In is not enabled yet in Firebase Authentication console.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network error while connecting to Google Sign-In. Please check your internet connection.';
    }
    return `Google sign-in failed (${code}). Please try again.`;
  }
  return err instanceof Error ? err.message : 'Unable to sign in with Google right now.';
}

export default function LoginPage() {
  const router = useRouter();
  const {
    hydrated,
    isAuthenticated,
    copy,
    language,
    loginWithFirebaseUser,
    showToast,
  } = useKrishi();

  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [hydrated, isAuthenticated, router]);

  if (hydrated && isAuthenticated) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F8FAF5] px-6 text-center text-[#14281D]">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-[#DCE6DA] bg-white px-8 py-6 shadow-sm">
          <KrishiLogo size="md" />
          <div className="flex items-center gap-2 text-sm font-bold text-[#355241]">
            <Loader2 className="h-4 w-4 animate-spin text-[#15803D]" />
            <span>Opening your dashboard...</span>
          </div>
        </div>
      </div>
    );
  }

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const credential = await signInWithGoogle();
      const user = credential.user;
      await loginWithFirebaseUser(user);
      showToast(
        user.displayName ? `Namaste, ${user.displayName.split(' ')[0]}!` : 'Signed in with Google',
        'Your farmer profile, crops & alerts are synced.'
      );
      router.push('/dashboard');
    } catch (err) {
      setError(formatFirebaseAuthError(err));
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#F8FAF5] lg:grid lg:h-dvh lg:grid-cols-12 lg:overflow-hidden">
      {/* Left Desktop Split Hero / Compact Mobile Top Banner */}
      <div className="relative h-56 shrink-0 overflow-hidden bg-[#14532D] sm:h-64 lg:col-span-6 lg:h-full xl:col-span-7">
        <SafeImage
          src="/images/bihar-farm-hero.jpg"
          alt="Morning sunrise over lush Bihar farmland"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D381E]/95 via-[#14532D]/55 to-[#0D381E]/35 lg:bg-gradient-to-br lg:from-[#0D381E]/90 lg:via-[#14532D]/55 lg:to-[#0D381E]/85" />

        <div className="relative z-10 flex h-full flex-col justify-between p-4 text-white sm:p-6 lg:p-10 xl:p-12">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              title="Back to KrishiIQ Home Overview"
              className="inline-flex items-center gap-2 rounded-2xl bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-xs transition-transform hover:scale-[1.02]"
            >
              <KrishiLogo size="sm" />
            </Link>
            <div className="lg:hidden">
              <LanguageSwitcher compact />
            </div>
          </div>

          <div className="pb-2 lg:my-auto lg:max-w-xl lg:pb-0">
            <div className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-amber-200 backdrop-blur-xs lg:inline-flex">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Farming Companion · Bihar</span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:mt-3 lg:text-4xl xl:text-5xl lg:leading-[1.12]">
              {copy.tagline}
            </h1>
            <p className="mt-1 text-xs font-medium text-emerald-50/95 sm:text-sm lg:mt-2.5 lg:text-lg">
              {copy.subtitle}
            </p>

            <p className="mt-4 hidden text-sm leading-relaxed text-emerald-100/85 lg:block">
              {copy.login.heroDesc}
            </p>

            <div className="mt-5 hidden flex-wrap gap-2.5 lg:flex">
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur-xs">
                <CheckCircle2 className="h-4 w-4 text-[#86EFAC]" />
                <span>Rabi, Kharif & Zaid Guides</span>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur-xs">
                <CheckCircle2 className="h-4 w-4 text-[#86EFAC]" />
                <span>Instant Leaf Diagnosis</span>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur-xs">
                <CheckCircle2 className="h-4 w-4 text-amber-300" />
                <span>Bihar Weather Alerts</span>
              </div>
            </div>
          </div>

          <div className="hidden items-center justify-between text-xs text-emerald-100/80 lg:flex">
            <span>Patna · Muzaffarpur · Nalanda · Darbhanga · Gaya</span>
            <span>Secured with Firebase Google Auth</span>
          </div>
        </div>
      </div>

      {/* Right Google-Only Auth Panel */}
      <div className="relative z-20 -mt-5 flex flex-1 flex-col justify-center px-4 pb-6 sm:px-6 lg:col-span-6 lg:mt-0 lg:h-full lg:px-8 xl:col-span-5 xl:px-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto w-full max-w-md rounded-3xl border border-[#DCE6DA] bg-white p-6 shadow-xl sm:p-8"
        >
          <div className="mb-5 hidden items-center justify-between lg:flex">
            <Badge variant="default" className="text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Google Sign-In
            </Badge>
            <LanguageSwitcher compact />
          </div>

          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#14281D] sm:text-2xl">
                {language === 'hi' ? 'KrishiIQ में साइन इन करें' : 'Welcome to KrishiIQ'}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#52665A]">
                {language === 'hi'
                  ? 'अपने खेत, मौसम और फसल सलाह देखने के लिए Google से जुड़ें।'
                  : 'Sign in with your Google account to manage your Bihar farm.'}
              </p>
            </div>
          </div>

          {error ? (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-semibold text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          ) : null}

          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="h-13 w-full rounded-2xl border-[#CFE0CC] bg-white text-base font-bold text-[#14281D] shadow-sm transition-all hover:border-[#15803D] hover:bg-[#F3F8F1]"
          >
            {googleLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-[#15803D]" />
                <span>
                  {language === 'hi' ? 'Google से साइन इन हो रहा है...' : 'Signing in with Google...'}
                </span>
              </>
            ) : (
              <>
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91Z"
                  />
                </svg>
                <span>{copy.login.continueWithGoogle}</span>
              </>
            )}
          </Button>

          <div className="mt-6 space-y-2.5 rounded-2xl border border-[#E6EFE4] bg-[#F7FBF5] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
              <span>
                {language === 'hi'
                  ? 'सिर्फ एक क्लिक में सुरक्षित Google लॉगिन'
                  : 'One-tap Google sign-in — no password to remember'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
              <span>
                {language === 'hi'
                  ? 'बिहार मौसम अलर्ट, फसल योजना और AI सहायता'
                  : 'Instant access to crops, leaf diagnosis & Bihar alerts'}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

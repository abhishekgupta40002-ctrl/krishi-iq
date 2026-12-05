import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Noto_Sans_Devanagari, Plus_Jakarta_Sans } from 'next/font/google';
import { FirebaseAnalyticsInit } from '@/components/firebase-analytics';
import { ToastViewport } from '@/components/ui/toast-viewport';
import { KrishiProvider } from '@/context/krishi-context';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: '--font-devanagari',
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono-code',
  subsets: ['latin'],
  weight: ['400', '600'],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'KrishiIQ – AI Farming Companion for Bihar',
  description:
    'Grow Smarter. Harvest Better. Personalized crop care, weather guidance, and AI-powered leaf diagnosis for farmers in Bihar, India.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#15803D',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${notoDevanagari.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8FAF5] text-[#14281D] selection:bg-[#DCFCE7] selection:text-[#14532D]">
        <KrishiProvider>
          <FirebaseAnalyticsInit />
          {children}
          <ToastViewport />
        </KrishiProvider>
      </body>
    </html>
  );
}

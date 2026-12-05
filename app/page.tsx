import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Cpu,
  Droplets,
  GitBranch,
  HelpCircle,
  LandPlot,
  Languages,
  LayoutDashboard,
  MapPin,
  Mic,
  Plus,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sprout,
  User,
} from 'lucide-react';
import { T } from '@/components/home/bilingual-text';
import {
  HomeHeaderActions,
  HomeHeroActions,
  HomeMobileDock,
  HomeSmartRouteLink,
} from '@/components/home/home-nav-actions';
import {
  LiveBiharWeatherCard,
  LiveBiharWeatherFallback,
} from '@/components/home/live-bihar-weather';
import {
  SITE_MODULES,
  TECH_PILLARS,
  WEBSITE_FAQS,
  WORKFLOW_STEPS,
  type SiteModuleItem,
} from '@/components/home/site-data';
import { KrishiLogo } from '@/components/krishi-logo';
import { BIHAR_DISTRICTS } from '@/data/bihar-locations';
import { CROP_CATALOG } from '@/data/mock-data';
import biharFarmHero from '@/public/images/bihar-farm-hero.jpg';
import diagnosisScanHero from '@/public/images/diagnosis-scan-hero.jpg';

export const metadata: Metadata = {
  title: 'KrishiIQ – AI Farming Companion for Bihar | Crops, Weather & Leaf Diagnosis',
  description:
    'Fast, bilingual (English & Hindi) AI farming platform for Bihar: live Open-Meteo weather & topsoil moisture, 8-stage crop plans, Gemini Vision leaf diagnosis, LangGraph assistant, and hourly alerts.',
  keywords: [
    'KrishiIQ',
    'Bihar agriculture app',
    'AI farming companion',
    'leaf disease diagnosis Gemini',
    'Open-Meteo farm weather Bihar',
    'Rabi Kharif Zaid crop care',
    'Bigha Katha farm tracker',
    'Makhana Shahi Litchi Wheat Bihar',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'KrishiIQ – AI Farming Companion for Bihar',
    description:
      'Live Open-Meteo soil & weather telemetry, 8-stage crop management, Gemini Vision leaf disease scanner, and a personal LangGraph crop assistant in English & Hindi.',
    type: 'website',
    locale: 'en_IN',
    alternateLocale: ['hi_IN'],
    images: [
      {
        url: '/images/bihar-farm-hero.jpg',
        width: 1200,
        height: 630,
        alt: 'KrishiIQ AI Farming Companion for Bihar',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KrishiIQ – AI Farming Companion for Bihar',
    description:
      'Grow Smarter. Harvest Better. Personalized crop care, Open-Meteo soil moisture & Gemini leaf diagnosis for Bihar farmers.',
    images: ['/images/bihar-farm-hero.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      name: 'KrishiIQ',
      applicationCategory: 'AgricultureApplication',
      operatingSystem: 'Web, Android, iOS',
      inLanguage: ['en', 'hi'],
      areaServed: {
        '@type': 'State',
        name: 'Bihar',
        containedInPlace: {
          '@type': 'Country',
          name: 'India',
        },
      },
      description:
        'Bilingual AI farming companion for Bihar offering live Open-Meteo weather & soil moisture telemetry, 8-stage crop calendars, Gemini Vision leaf disease diagnosis, and a stateful LangGraph crop assistant.',
      featureList: [
        'Farm Command Dashboard with Bihar land unit conversions (Bigha, Katha, Acre, Hectare, Decimal)',
        '8-stage Crop Growth Timeline, soil moisture charts, and NPK tracking across 10 regional Bihar crops',
        'AI Leaf & Crop Disease Diagnosis powered by Google Gemini Vision with automatic client compression',
        'Personal LangGraph Crop Assistant with MongoDB checkpoint memory, voice input, and photo chat',
        'Hourly cached Open-Meteo weather, irrigation, and crop stage alerts',
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: WEBSITE_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.qEn,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.aEn,
        },
      })),
    },
  ],
};

const QUICK_SITEMAP = [
  { href: '/dashboard', labelEn: 'Dashboard', labelHi: 'डैशबोर्ड', subEn: 'Daily summary', subHi: 'दैनिक सारांश' },
  { href: '/my-crops', labelEn: 'My Crops', labelHi: 'मेरी फसलें', subEn: '8-stage hub', subHi: '8-चरणीय ट्रैक' },
  { href: '/my-crops/add', labelEn: 'Add Crop', labelHi: 'फसल जोड़ें', subEn: '4-step wizard', subHi: '4-चरणीय सेटअप' },
  { href: '/diagnosis', labelEn: 'Leaf Scan', labelHi: 'रोग पहचान', subEn: 'Gemini Vision', subHi: 'फोटो जांच' },
  { href: '/alerts', labelEn: 'Crop Alerts', labelHi: 'फसल अलर्ट', subEn: '1h smart engine', subHi: 'स्मार्ट अलर्ट' },
  { href: '/profile', labelEn: 'Profile & Units', labelHi: 'प्रोफ़ाइल', subEn: 'Bigha / Katha', subHi: 'बीघा / कट्ठा' },
];

const SEASON_PILL_CLASSES: Record<string, string> = {
  Rabi: 'bg-amber-100 text-amber-900 border-amber-200',
  Kharif: 'bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]',
  Zaid: 'bg-sky-100 text-sky-900 border-sky-200',
};

function ModuleIcon({ id }: { id: SiteModuleItem['id'] }) {
  switch (id) {
    case 'dashboard':
      return <LayoutDashboard className="h-5 w-5" />;
    case 'crops':
      return <Sprout className="h-5 w-5" />;
    case 'diagnosis':
      return <ScanLine className="h-5 w-5" />;
    case 'assistant':
      return <GitBranch className="h-5 w-5" />;
    case 'alerts':
      return <BellRing className="h-5 w-5" />;
    default:
      return <MapPin className="h-5 w-5" />;
  }
}

function ModuleMiniPreview({ id }: { id: SiteModuleItem['id'] }) {
  switch (id) {
    case 'dashboard':
      return (
        <div className="rounded-2xl border border-[#E2EAE0] bg-[#F6FAF4] p-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white p-2 shadow-2xs">
              <p className="text-[10px] font-semibold text-[#52665A]">
                <T en="Active" hi="सक्रिय" />
              </p>
              <p className="text-sm font-extrabold text-[#14281D]">3</p>
            </div>
            <div className="rounded-xl bg-white p-2 shadow-2xs">
              <p className="text-[10px] font-semibold text-[#52665A]">
                <T en="Moisture" hi="नमी" />
              </p>
              <p className="text-sm font-extrabold text-[#15803D]">68%</p>
            </div>
            <div className="rounded-xl bg-white p-2 shadow-2xs">
              <p className="text-[10px] font-semibold text-[#52665A]">
                <T en="Alerts" hi="अलर्ट" />
              </p>
              <p className="text-sm font-extrabold text-amber-700">4</p>
            </div>
          </div>
        </div>
      );

    case 'crops':
      return (
        <div className="rounded-2xl border border-[#E2EAE0] bg-[#F6FAF4] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#14532D]">
            <span>
              <T en="Stage 4 of 8 · Vegetative" hi="चरण 4 / 8 · वानस्पतिक वृद्धि" />
            </span>
            <span>42%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCE9D8]">
            <div className="h-full w-[42%] rounded-full bg-gradient-to-r from-[#15803D] to-[#22C55E]" />
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#52665A]">
            <span>N 54% · P 86% · K 82%</span>
            <span className="text-[#15803D]">
              <T en="5-Day Soil Chart" hi="5-दिन नमी चार्ट" />
            </span>
          </div>
        </div>
      );

    case 'diagnosis':
      return (
        <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-amber-200/80 bg-amber-50/70 p-2.5">
          <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-amber-200 bg-[#14281D]">
            <Image
              src={diagnosisScanHero}
              alt="Sample leaf disease diagnosis preview"
              fill
              sizes="64px"
              className="object-cover"
            />
            <span
              aria-hidden
              className="animate-scan-beam absolute left-0 right-0 h-0.5 bg-emerald-300 shadow-[0_0_8px_#4ADE80]"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-xs font-extrabold text-[#14281D]">
                <T en="Leaf Rust Check" hi="रतुआ रोग जांच" />
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-amber-800">
                92%
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[#52665A]">
              <T en="Auto-compressed ≤ 2 MB · Eco Mode" hi="ऑटो-कम्प्रेशन ≤ 2 MB" />
            </p>
          </div>
        </div>
      );

    case 'assistant':
      return (
        <div className="rounded-2xl border border-[#E2EAE0] bg-[#F6FAF4] p-3 space-y-1.5">
          <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-xs bg-[#15803D] px-2.5 py-1.5 text-[11px] font-semibold text-white">
            <T en="Should I apply Urea before Friday rain?" hi="क्या बारिश से पहले यूरिया डालें?" />
          </div>
          <div className="flex items-center gap-1.5 rounded-xl rounded-tl-xs border border-[#DCE6DA] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#14281D]">
            <Mic className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
            <span className="truncate">
              <T
                en="Hold Urea until 6 Dec rain settles (soil 68%)."
                hi="6 दिसंबर की बारिश के बाद ही यूरिया डालें।"
              />
            </span>
          </div>
        </div>
      );

    case 'alerts':
      return (
        <div className="rounded-2xl border border-amber-200/80 bg-[#FFFBEB] p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-800">
              <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
              <T en="High: Rain Bund" hi="उच्च: जल निकासी" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <T en="Med: CRI Stage" hi="मध्यम: सिंचाई" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#14532D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
              <T en="1h Cache" hi="1-घंटा कैश" />
            </span>
          </div>
        </div>
      );

    default:
      return (
        <div className="rounded-2xl border border-sky-200/70 bg-sky-50/70 p-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#14281D]">
            <span>
              <T en="1. Crop → 2. Pin → 3. Soil → 4. Plan" hi="1. फसल → 2. पिन → 3. मिट्टी → 4. योजना" />
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold text-[#14532D]">
            <span className="rounded-lg bg-white px-2 py-0.5">Firebase Auth</span>
            <span className="rounded-lg bg-white px-2 py-0.5">MongoDB Sync</span>
            <span className="rounded-lg bg-white px-2 py-0.5">Bigha / Katha</span>
          </div>
        </div>
      );
  }
}

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAF5] text-[#14281D] pb-20 md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E2EAE0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <Link href="/" className="shrink-0 focus:outline-none">
            <KrishiLogo size="sm" />
          </Link>

          <nav aria-label="Home Navigation" className="hidden items-center gap-6 text-sm font-semibold text-[#42594B] lg:flex">
            <a href="#features" className="transition-colors hover:text-[#15803D]">
              <T en="Website Modules" hi="वेबसाइट मॉड्यूल" />
            </a>
            <a href="#workflow" className="transition-colors hover:text-[#15803D]">
              <T en="How It Works" hi="कैसे काम करता है" />
            </a>
            <a href="#crops" className="transition-colors hover:text-[#15803D]">
              <T en="Bihar Crops & Units" hi="फसलें और इकाइयां" />
            </a>
            <a href="#technology" className="transition-colors hover:text-[#15803D]">
              <T en="AI & Weather" hi="AI और मौसम" />
            </a>
            <a href="#faq" className="transition-colors hover:text-[#15803D]">
              <T en="FAQ" hi="सवाल-जवाब" />
            </a>
          </nav>

          <HomeHeaderActions />
        </div>

        {/* Mobile/Tablet Quick Section Jump Strip */}
        <div className="border-t border-[#EEF3EC] bg-[#FAFDF9] lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2 no-scrollbar sm:px-6">
            <a
              href="#features"
              className="shrink-0 rounded-full border border-[#DCE6DA] bg-white px-3 py-1 text-xs font-bold text-[#14532D] active:bg-[#DCFCE7]"
            >
              <T en="6 Modules" hi="6 मॉड्यूल" />
            </a>
            <a
              href="#workflow"
              className="shrink-0 rounded-full border border-[#DCE6DA] bg-white px-3 py-1 text-xs font-bold text-[#42594B] active:bg-[#DCFCE7]"
            >
              <T en="4-Step Journey" hi="4-चरणीय प्रक्रिया" />
            </a>
            <a
              href="#crops"
              className="shrink-0 rounded-full border border-[#DCE6DA] bg-white px-3 py-1 text-xs font-bold text-[#42594B] active:bg-[#DCFCE7]"
            >
              <T en="10 Bihar Crops" hi="10 बिहार फसलें" />
            </a>
            <a
              href="#districts"
              className="shrink-0 rounded-full border border-[#DCE6DA] bg-white px-3 py-1 text-xs font-bold text-[#42594B] active:bg-[#DCFCE7]"
            >
              <T en="15 Districts & Bigha" hi="15 जिले व बीघा" />
            </a>
            <a
              href="#technology"
              className="shrink-0 rounded-full border border-[#DCE6DA] bg-white px-3 py-1 text-xs font-bold text-[#42594B] active:bg-[#DCFCE7]"
            >
              <T en="AI & Open-Meteo" hi="AI व मौसम" />
            </a>
            <a
              href="#faq"
              className="shrink-0 rounded-full border border-[#DCE6DA] bg-white px-3 py-1 text-xs font-bold text-[#42594B] active:bg-[#DCFCE7]"
            >
              <T en="FAQ" hi="सवाल-जवाब" />
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#E2EAE0] bg-gradient-to-b from-[#F2F9F0] via-[#F8FAF5] to-[#F8FAF5]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#DCFCE7] opacity-70 blur-3xl sm:h-96 sm:w-96"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-24 bottom-0 h-56 w-56 rounded-full bg-amber-100/70 blur-3xl"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-12 lg:py-14">
            <div className="grid items-center gap-7 lg:grid-cols-12 lg:gap-10">
              {/* Left Hero Copy */}
              <div className="space-y-5 lg:col-span-6">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-[11px] font-extrabold text-[#14532D] sm:text-xs">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span className="truncate">
                    <T
                      en="AI Farming Companion Built for Bihar · EN & हिंदी"
                      hi="बिहार के किसानों के लिए AI कृषि साथी · हिंदी व EN"
                    />
                  </span>
                </div>

                <h1 className="text-[1.9rem] font-extrabold tracking-tight text-[#14281D] leading-[1.14] sm:text-4xl lg:text-[2.95rem] lg:leading-[1.09]">
                  <T
                    en="Grow Smarter. Harvest Better. Every Field Explained & Guided."
                    hi="समझदारी से उगाएं। बेहतर फसल पाएं। हर खेत की संपूर्ण देखभाल।"
                  />
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-[#42594B] sm:text-base">
                  <T
                    en="KrishiIQ combines live Open-Meteo weather & topsoil moisture, 8-stage Bihar crop calendars, Gemini Vision leaf disease scans, and a LangGraph AI agronomist who knows every acre, bigha, or katha of your land."
                    hi="KrishiIQ एक ही जगह पर लाइव Open-Meteo मौसम और मिट्टी की नमी, 8-चरणीय फसल योजना, Gemini Vision पत्ती रोग जांच और आपके खेत की स्थिति समझने वाले LangGraph AI कृषि सहायक को जोड़ता है।"
                  />
                </p>

                <HomeHeroActions />

                {/* Trust Stats */}
                <div className="grid grid-cols-3 gap-2.5 pt-1 sm:gap-3">
                  <div className="rounded-2xl border border-[#E2EAE0] bg-white/90 p-3 shadow-2xs">
                    <p className="text-lg font-extrabold text-[#15803D] sm:text-xl">10+</p>
                    <p className="text-[11px] font-semibold leading-tight text-[#52665A] sm:text-xs">
                      <T en="Bihar Crops & Custom" hi="बिहार की प्रमुख फसलें" />
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E2EAE0] bg-white/90 p-3 shadow-2xs">
                    <p className="text-lg font-extrabold text-[#14281D] sm:text-xl">15</p>
                    <p className="text-[11px] font-semibold leading-tight text-[#52665A] sm:text-xs">
                      <T en="Districts · Bigha/Katha" hi="जिले · बीघा/कट्ठा" />
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E2EAE0] bg-white/90 p-3 shadow-2xs">
                    <p className="text-lg font-extrabold text-[#D97706] sm:text-xl">24/7</p>
                    <p className="text-[11px] font-semibold leading-tight text-[#52665A] sm:text-xs">
                      <T en="Gemini + LangGraph" hi="Gemini + LangGraph AI" />
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Visual Farm Card + Live SSR/Cached Open-Meteo Telemetry */}
              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-3xl border border-[#D4E6D0] bg-[#14532D] shadow-xl">
                  <div className="relative aspect-[16/11] w-full sm:aspect-[16/10] lg:aspect-[16/12]">
                    <Image
                      src={biharFarmHero}
                      alt="Morning sunrise over lush Bihar farmland"
                      fill
                      preload
                      placeholder="blur"
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D381E]/95 via-[#14532D]/35 to-[#0D381E]/35" />

                    {/* Top Preview Chips */}
                    <div className="absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2 sm:left-4 sm:right-4 sm:top-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-[#14532D] shadow-sm">
                        <Sprout className="h-3.5 w-3.5 text-[#15803D]" />
                        <T en="Rabi · Kharif · Zaid" hi="रबी · खरीफ · जायद" />
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0D381E]/75 px-3 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-xs">
                        <ScanLine className="h-3.5 w-3.5" />
                        <T en="Leaf Scan + Chat" hi="रोग स्कैन + चैट" />
                      </span>
                    </div>

                    {/* Live Server-Cached Weather Telemetry */}
                    <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4">
                      <Suspense fallback={<LiveBiharWeatherFallback />}>
                        <LiveBiharWeatherCard />
                      </Suspense>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Instant Sitemap Overview Strip */}
            <div className="mt-7 sm:mt-10">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#52665A]">
                  <T en="Complete Website Map — 6 Connected Workspaces" hi="संपूर्ण वेबसाइट मानचित्र — 6 जुड़े हुए हिस्से" />
                </p>
                <span className="hidden text-xs font-semibold text-[#15803D] sm:inline">
                  <T en="Server-rendered fast entry · One-tap Google sync" hi="तेज़ SSR लोडिंग · Google सिंक" />
                </span>
              </div>

              <div className="-mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
                {QUICK_SITEMAP.map((item) => (
                  <HomeSmartRouteLink
                    key={item.href}
                    targetHref={item.href}
                    className="group flex min-w-[155px] shrink-0 snap-start items-center justify-between gap-2 rounded-2xl border border-[#DCE6DA] bg-white px-3.5 py-2.5 shadow-2xs transition-all hover:border-[#15803D] hover:bg-[#F3F8F1] lg:min-w-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#14281D] group-hover:text-[#15803D]">
                        <T en={item.labelEn} hi={item.labelHi} />
                      </p>
                      <p className="truncate text-[11px] text-[#52665A]">
                        <T en={item.subEn} hi={item.subHi} />
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#6D8275] transition-transform group-hover:translate-x-0.5 group-hover:text-[#15803D]" />
                  </HomeSmartRouteLink>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Complete Website Module Breakdown */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#14532D]">
              <Compass className="h-3.5 w-3.5" />
              <T en="Inside KrishiIQ" hi="KrishiIQ के अंदर क्या है" />
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#14281D] sm:text-3xl">
              <T
                en="Every Page & Tool on the Platform, Explained Clearly"
                hi="वेबसाइट का हर पेज और टूल, सरल भाषा में"
              />
            </h2>
            <p className="text-sm leading-relaxed text-[#52665A] sm:text-base">
              <T
                en="From morning weather and soil moisture checks to diagnosing leaf spots and chatting with an AI agronomist, here is everything you can do once signed in."
                hi="सुबह के मौसम व मिट्टी की नमी की जांच से लेकर पत्तियों के रोग पहचानने और AI विशेषज्ञ से बात करने तक, यहाँ जानें पूरा प्लेटफॉर्म कैसे मदद करता है।"
              />
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {SITE_MODULES.map((mod) => (
              <article
                key={mod.id}
                className="krishi-card krishi-card-hover flex h-full flex-col justify-between rounded-3xl p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                          mod.accent === 'amber'
                            ? 'bg-amber-100 text-amber-700'
                            : mod.accent === 'sky'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                      >
                        <ModuleIcon id={mod.id} />
                      </div>
                      <span className="rounded-full border border-[#E2EAE0] bg-[#F6FAF4] px-2.5 py-0.5 text-[11px] font-bold text-[#355241]">
                        <T en={mod.badgeEn} hi={mod.badgeHi} />
                      </span>
                    </div>
                    <span className="rounded-lg bg-[#EFF4EC] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52665A]">
                      {mod.route}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold tracking-tight text-[#14281D]">
                      <T en={mod.titleEn} hi={mod.titleHi} />
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#42594B]">
                      <T en={mod.descEn} hi={mod.descHi} />
                    </p>
                  </div>

                  <ModuleMiniPreview id={mod.id} />

                  <ul className="space-y-1.5">
                    {mod.highlightsEn.map((item, idx) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs font-medium leading-relaxed text-[#355241]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                        <span>
                          <T en={item} hi={mod.highlightsHi[idx] ?? item} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-[#EEF3EC] pt-3.5">
                  <HomeSmartRouteLink
                    targetHref={mod.route}
                    className="inline-flex min-h-10 w-full items-center justify-between rounded-xl bg-[#F3F8F1] px-3.5 py-2 text-xs font-extrabold text-[#14532D] transition-colors hover:bg-[#DCFCE7]"
                  >
                    <span>
                      <T en={mod.ctaEn} hi={mod.ctaHi} />
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#15803D]" />
                  </HomeSmartRouteLink>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 2: 4-Step End-to-End Farmer Journey */}
        <section id="workflow" className="border-y border-[#E2EAE0] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                  <Sprout className="h-3.5 w-3.5" />
                  <T en="Simple 4-Step Flow" hi="आसान 4-चरणीय प्रक्रिया" />
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#14281D] sm:text-3xl">
                  <T
                    en="How Farmers Use KrishiIQ from Day One to Harvest"
                    hi="बुवाई से कटाई तक किसान KrishiIQ का उपयोग कैसे करते हैं"
                  />
                </h2>
              </div>
              <HomeSmartRouteLink
                targetHref="/my-crops/add"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#14532D] sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>
                  <T en="Start 4-Step Field Setup" hi="नया खेत सेटअप शुरू करें" />
                </span>
              </HomeSmartRouteLink>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative flex flex-col justify-between rounded-3xl border border-[#E2EAE0] bg-[#FAFDF9] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#14532D] font-mono text-sm font-extrabold text-white shadow-xs">
                        {item.step}
                      </span>
                      <span className="rounded-full bg-[#EFF4EC] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#52665A]">
                        {item.route}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-[#14281D]">
                      <T en={item.titleEn} hi={item.titleHi} />
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#42594B]">
                      <T en={item.descEn} hi={item.descHi} />
                    </p>
                  </div>

                  <div className="mt-4 pt-2">
                    <HomeSmartRouteLink
                      targetHref={item.route}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#15803D] hover:underline"
                    >
                      <span>
                        <T en="Go to step" hi="इस चरण पर जाएं" />
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </HomeSmartRouteLink>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: 10 Bihar Crops & 15 Districts + Local Land Units */}
        <section id="crops" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#14532D]">
                <Sprout className="h-3.5 w-3.5" />
                <T en="Bihar Crop Catalog" hi="बिहार फसल कैटलॉग" />
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#14281D] sm:text-3xl">
                <T
                  en="10 Regional Crops Ready Out of the Box (+ Custom Crops)"
                  hi="बिहार की 10 प्रमुख फसलें तैयार (+ अन्य फसल जोड़ने की सुविधा)"
                />
              </h2>
              <p className="text-sm text-[#52665A] sm:text-base">
                <T
                  en="Each crop includes Bihar-recommended varieties, cultivation methods, typical duration days, and seasonal schedules across Rabi, Kharif, and Zaid."
                  hi="हर फसल में बिहार की प्रमुख किस्में, खेती का तरीका, औसत दिन और रबी, खरीफ व जायद के अनुसार पूरी योजना शामिल है।"
                />
              </p>
            </div>
            <p className="text-xs font-bold text-[#52665A] md:hidden">
              <T en="Swipe sideways to explore all 10 crops →" hi="सभी 10 फसलें देखने के लिए स्वाइप करें →" />
            </p>
          </div>

          {/* Mobile Horizontal Snap Carousel / Desktop 5-Column Grid */}
          <div className="-mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 lg:grid-cols-5 md:overflow-visible md:px-0">
            {CROP_CATALOG.map((crop) => {
              const isSvg = crop.image.toLowerCase().endsWith('.svg');
              return (
                <div
                  key={crop.key}
                  className="krishi-card krishi-card-hover flex min-w-[215px] shrink-0 snap-start flex-col overflow-hidden rounded-3xl md:min-w-0"
                >
                  <div className="relative h-32 w-full overflow-hidden bg-[#E5EFE3]">
                    {isSvg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={crop.image}
                        alt={crop.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={crop.image}
                        alt={crop.name}
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 220px, 240px"
                        className="object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <span
                      className={`absolute left-2.5 top-2.5 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                        SEASON_PILL_CLASSES[crop.defaultSeason] ??
                        'bg-white text-[#14281D] border-[#DCE6DA]'
                      }`}
                    >
                      {crop.defaultSeason}
                    </span>
                    <span className="absolute bottom-2 right-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      ~{crop.typicalDurationDays}d
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#14281D]">{crop.name}</h3>
                      <p className="text-xs font-semibold text-[#15803D]">{crop.nameHi}</p>
                    </div>
                    <div className="mt-2.5 space-y-1 border-t border-[#EEF3EC] pt-2">
                      <p className="truncate text-[11px] font-semibold text-[#355241]">
                        {crop.popularVarieties[0]}
                      </p>
                      <p className="line-clamp-1 text-[11px] text-[#52665A]">
                        {crop.cultivationMethod}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 15 Bihar Districts + Local Land Unit Converter Card */}
          <div id="districts" className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#E2EAE0] bg-white p-5 shadow-xs lg:col-span-7 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#14281D] sm:text-lg">
                      <T
                        en="15 Bihar Districts, Agro-Zones & Soil Profiles"
                        hi="बिहार के 15 जिले, कृषि क्षेत्र और मिट्टी प्रोफ़ाइल"
                      />
                    </h3>
                    <p className="text-xs text-[#52665A]">
                      <T
                        en="Pre-configured blocks, typical alluvial/clay soils, and flood risk levels"
                        hi="ब्लॉक सूची, स्थानीय मिट्टी प्रकार और बाढ़-जोखिम जानकारी सहित"
                      />
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {BIHAR_DISTRICTS.map((dist) => (
                  <span
                    key={dist.name}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6DA] bg-[#F7FBF5] px-3 py-1 text-xs font-bold text-[#14281D]"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        dist.floodRisk === 'High'
                          ? 'bg-amber-500'
                          : dist.floodRisk === 'Moderate'
                            ? 'bg-sky-500'
                            : 'bg-[#15803D]'
                      }`}
                    />
                    <span>{dist.name}</span>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[11px] font-medium text-[#52665A]">
                <T
                  en="Plus custom village names and GPS coordinates anywhere via Open-Meteo Geocoding."
                  hi="साथ ही Open-Meteo जियोकोडिंग से अपने गांव का नाम या खेत की GPS पिन भी चुन सकते हैं।"
                />
              </p>
            </div>

            <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#FFFBEB] via-white to-[#F2F9F0] p-5 shadow-xs lg:col-span-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                  <LandPlot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#14281D] sm:text-lg">
                    <T
                      en="Bihar Land Units & Bilingual UI"
                      hi="बिहार भूमि इकाइयां और द्विभाषी सुविधा"
                    />
                  </h3>
                  <p className="text-xs text-[#52665A]">
                    <T
                      en="Automatic conversions across every dashboard total"
                      hi="डैशबोर्ड पर आपकी चुनी हुई इकाई में स्वतः गणना"
                    />
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3">
                  <p className="font-semibold text-[#52665A]">1 Acre</p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#14532D]">1.6 Bigha</p>
                </div>
                <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3">
                  <p className="font-semibold text-[#52665A]">1 Acre</p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#14532D]">32 Katha</p>
                </div>
                <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3">
                  <p className="font-semibold text-[#52665A]">1 Acre</p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#14532D]">100 Decimal</p>
                </div>
                <div className="rounded-2xl border border-[#E2EAE0] bg-white p-3">
                  <p className="font-semibold text-[#52665A]">
                    <T en="Languages" hi="भाषाएं" />
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#D97706]">
                    <Languages className="h-4 w-4" />
                    <span>EN + हिंदी</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: AI, Telemetry & Cloud Architecture */}
        <section
          id="technology"
          className="border-y border-[#14532D]/15 bg-gradient-to-br from-[#103E22] via-[#14532D] to-[#166534] text-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-extrabold text-amber-200">
                <Cpu className="h-3.5 w-3.5" />
                <T en="How KrishiIQ Works Under the Hood" hi="तकनीक और लाइव डेटा इंजन" />
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                <T
                  en="Built for Real Rural Connectivity & Accurate Agronomy"
                  hi="गांव के नेटवर्क और सटीक कृषि सलाह के लिए निर्मित"
                />
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/85 sm:text-base">
                <T
                  en="Every screen on this website connects directly to live weather, vision AI, and stateful conversation memory—without sacrificing speed on low-cost Android phones."
                  hi="वेबसाइट का हर मॉड्यूल लाइव मौसम डेटा, विज़न AI और चैट मेमोरी से जुड़ा है, और साधारण मोबाइल फोन पर भी तेज़ी से चलता है।"
                />
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TECH_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.labelEn}
                  className="flex flex-col justify-between rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-emerald-100">
                      {idx === 0 ? (
                        <Droplets className="h-3.5 w-3.5 text-sky-300" />
                      ) : idx === 1 ? (
                        <ScanLine className="h-3.5 w-3.5 text-amber-300" />
                      ) : idx === 2 ? (
                        <GitBranch className="h-3.5 w-3.5 text-emerald-300" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                      )}
                      <span>
                        <T en={pillar.labelEn} hi={pillar.labelHi} />
                      </span>
                    </span>

                    <h3 className="mt-3.5 text-base font-extrabold text-white">
                      <T en={pillar.titleEn} hi={pillar.titleHi} />
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/85 sm:text-sm">
                      <T en={pillar.detailEn} hi={pillar.detailHi} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 5: Accessible Zero-JS FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#14532D]">
              <HelpCircle className="h-3.5 w-3.5" />
              <T en="Common Questions" hi="अक्सर पूछे जाने वाले सवाल" />
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#14281D] sm:text-3xl">
              <T en="Frequently Asked Questions" hi="सामान्य प्रश्न और उत्तर" />
            </h2>
          </div>

          <div className="mt-6 space-y-3">
            {WEBSITE_FAQS.map((item) => (
              <details
                key={item.qEn}
                className="group rounded-2xl border border-[#E2EAE0] bg-white p-4 shadow-2xs transition-colors open:border-[#86EFAC] open:bg-[#FAFDF9] sm:p-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-extrabold text-[#14281D] sm:text-base [&::-webkit-details-marker]:hidden">
                  <span>
                    <T en={item.qEn} hi={item.qHi} />
                  </span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-[#15803D] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="mt-3 border-t border-[#EEF3EC] pt-3 text-sm leading-relaxed text-[#42594B]">
                  <T en={item.aEn} hi={item.aHi} />
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 sm:pb-14">
          <div className="relative overflow-hidden rounded-3xl border border-[#BBF7D0] bg-gradient-to-r from-[#DCFCE7] via-[#F2FBF4] to-[#FEF3C7] p-6 shadow-md sm:p-10">
            <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="max-w-xl space-y-2">
                <h2 className="text-2xl font-extrabold tracking-tight text-[#14281D] sm:text-3xl">
                  <T
                    en="Ready to Manage Your Bihar Crops Smarter?"
                    hi="क्या आप अपने खेतों की स्मार्ट देखभाल शुरू करने के लिए तैयार हैं?"
                  />
                </h2>
                <p className="text-sm leading-relaxed text-[#355241] sm:text-base">
                  <T
                    en="Sign in with Google in one tap to unlock your Farm Dashboard, 4-Step Crop Setup, Gemini Leaf Scanner, and Hourly Alerts."
                    hi="अपने फ़ार्म डैशबोर्ड, 4-चरणीय फसल सेटअप, रोग स्कैनर और लाइव अलर्ट का उपयोग करने के लिए Google से साइन इन करें।"
                  />
                </p>
              </div>
              <div className="shrink-0">
                <HomeHeroActions />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Full Route Map */}
      <footer className="border-t border-[#E2EAE0] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="space-y-2.5 md:col-span-5">
              <KrishiLogo size="md" />
              <p className="max-w-sm text-xs leading-relaxed text-[#52665A] sm:text-sm">
                <T
                  en="KrishiIQ is an AI farming companion built for Bihar — combining Open-Meteo weather telemetry, 8-stage crop schedules, Gemini Vision leaf diagnostics, and LangGraph crop chat."
                  hi="KrishiIQ बिहार के किसानों के लिए बना AI कृषि साथी है — लाइव Open-Meteo मौसम, 8-चरणीय फसल देखभाल, Gemini रोग जांच और LangGraph चैट के साथ।"
                />
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7">
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#14281D]">
                  <T en="Core App" hi="मुख्य ऐप" />
                </p>
                <ul className="space-y-1.5 text-xs font-semibold text-[#42594B]">
                  <li>
                    <HomeSmartRouteLink targetHref="/dashboard" className="hover:text-[#15803D]">
                      <T en="Farm Dashboard" hi="फ़ार्म डैशबोर्ड" />
                    </HomeSmartRouteLink>
                  </li>
                  <li>
                    <HomeSmartRouteLink targetHref="/my-crops" className="hover:text-[#15803D]">
                      <T en="My Crops" hi="मेरी फसलें" />
                    </HomeSmartRouteLink>
                  </li>
                  <li>
                    <HomeSmartRouteLink targetHref="/my-crops/add" className="hover:text-[#15803D]">
                      <T en="Register New Crop" hi="नई फसल जोड़ें" />
                    </HomeSmartRouteLink>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#14281D]">
                  <T en="AI & Alerts" hi="AI और अलर्ट" />
                </p>
                <ul className="space-y-1.5 text-xs font-semibold text-[#42594B]">
                  <li>
                    <HomeSmartRouteLink targetHref="/diagnosis" className="hover:text-[#15803D]">
                      <T en="AI Leaf Diagnosis" hi="AI पत्ती रोग जांच" />
                    </HomeSmartRouteLink>
                  </li>
                  <li>
                    <HomeSmartRouteLink targetHref="/alerts" className="hover:text-[#15803D]">
                      <T en="Crop & Weather Alerts" hi="फसल और मौसम अलर्ट" />
                    </HomeSmartRouteLink>
                  </li>
                  <li>
                    <HomeSmartRouteLink targetHref="/my-crops" className="hover:text-[#15803D]">
                      <T en="LangGraph Crop Chat" hi="AI फसल सहायक" />
                    </HomeSmartRouteLink>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#14281D]">
                  <T en="Account" hi="खाता" />
                </p>
                <ul className="space-y-1.5 text-xs font-semibold text-[#42594B]">
                  <li>
                    <Link href="/login" className="inline-flex items-center gap-1 hover:text-[#15803D]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>
                        <T en="Google Sign-In" hi="Google साइन-इन" />
                      </span>
                    </Link>
                  </li>
                  <li>
                    <HomeSmartRouteLink
                      targetHref="/profile"
                      className="inline-flex items-center gap-1 hover:text-[#15803D]"
                    >
                      <User className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>
                        <T en="Profile & Land Units" hi="प्रोफ़ाइल व भूमि इकाई" />
                      </span>
                    </HomeSmartRouteLink>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col items-start justify-between gap-2 border-t border-[#EEF3EC] pt-5 text-xs text-[#6D8275] sm:flex-row sm:items-center">
            <p>KrishiIQ · Grow Smarter. Harvest Better. · Bihar, India</p>
            <p>Open-Meteo · Google Gemini Vision · LangGraph · Firebase · MongoDB</p>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Quick-Action Dock */}
      <HomeMobileDock />
    </div>
  );
}

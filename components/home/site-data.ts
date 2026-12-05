export interface SiteModuleItem {
  id: string;
  route: string;
  badgeEn: string;
  badgeHi: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  highlightsEn: string[];
  highlightsHi: string[];
  ctaEn: string;
  ctaHi: string;
  accent: 'green' | 'amber' | 'sky' | 'emerald';
}

export const SITE_MODULES: SiteModuleItem[] = [
  {
    id: 'dashboard',
    route: '/dashboard',
    badgeEn: 'Daily Command Center',
    badgeHi: 'दैनिक कमांड सेंटर',
    titleEn: 'Farm Command Dashboard',
    titleHi: 'फ़ार्म कमांड डैशबोर्ड',
    descEn:
      'See active crops, total land in your Bihar unit, prioritized alerts, live Open-Meteo 5-day weather, and per-plot topsoil moisture watch in one glance.',
    descHi:
      'सक्रिय फसलें, अपनी बिहार इकाई में कुल रकबा, प्राथमिकता वाले अलर्ट, लाइव 5-दिन का मौसम और हर खेत की मिट्टी नमी एक नज़र में देखें।',
    highlightsEn: [
      'Dynamic cultivated land in Bigha, Katha, Acre or Hectare',
      'Crop Field Weather Watch with spray-window status',
      'Instant priority alert counts (High, Medium & Low)',
    ],
    highlightsHi: [
      'बीघा, कट्ठा, एकड़ या हेक्टेयर में कुल खेती रकबा',
      'फसल-वार मिट्टी नमी और छिड़काव अनुकूलता जांच',
      'उच्च, मध्यम और सामान्य अलर्ट की तुरंत गिनती',
    ],
    ctaEn: 'Open Dashboard',
    ctaHi: 'डैशबोर्ड खोलें',
    accent: 'green',
  },
  {
    id: 'crops',
    route: '/my-crops',
    badgeEn: '8-Stage Growth Hub',
    badgeHi: '8-चरणीय फसल प्रबंधन',
    titleEn: 'My Crops & Field Management',
    titleHi: 'मेरी फसलें और खेत प्रबंधन',
    descEn:
      'Track every field from Land Preparation to Harvest Ready with a 5-day soil moisture chart, NPK nutrient bars, daily checklists, and activity logs.',
    descHi:
      'भूमि तैयारी से कटाई तक हर फसल ट्रैक करें—5-दिन मिट्टी नमी चार्ट, NPK पोषण स्तर, दैनिक कार्य सूची और गतिविधि इतिहास के साथ।',
    highlightsEn: [
      '8-stage lifecycle timeline & sowing-to-harvest tracker',
      'Interactive 5-day topsoil moisture Recharts trend',
      'Daily irrigation, fertilizer & harvest prep checklists',
    ],
    highlightsHi: [
      '8-चरणीय विकास समयरेखा और बुवाई-कटाई ट्रैकर',
      '5-दिन मिट्टी नमी ग्राफ़ और NPK पोषक स्तर',
      'सिंचाई, खाद और कटाई तैयारी के दैनिक चेकलिस्ट',
    ],
    ctaEn: 'Explore My Crops',
    ctaHi: 'मेरी फसलें देखें',
    accent: 'emerald',
  },
  {
    id: 'diagnosis',
    route: '/diagnosis',
    badgeEn: 'Gemini Vision AI',
    badgeHi: 'Gemini विज़न AI',
    titleEn: 'AI Leaf & Disease Diagnosis',
    titleHi: 'AI पत्ती एवं रोग पहचान',
    descEn:
      'Snap or upload a leaf photo (or test with a sample leaf). Client-side resizing optimizes rural bandwidth before Gemini Vision identifies symptoms and remedies.',
    descHi:
      'पत्ती की फोटो खींचें या अपलोड करें। धीमे नेटवर्क के लिए ऑटो-कम्प्रेशन के बाद Gemini Vision रोग के लक्षण, गंभीरता और सुरक्षित उपचार बताता है।',
    highlightsEn: [
      'Auto image compression & Eco / Balanced token modes',
      'Severity badge, confidence %, & immediate actions',
      'In-report Gemini follow-up Q&A & Save to Crop log',
    ],
    highlightsHi: [
      'कम डेटा में तेज़ अपलोड और इको / बैलेंस्ड मोड',
      'रोग की गंभीरता, विश्वसनीयता % और तुरंत उपाय',
      'रिपोर्ट के अंदर फॉलो-अप सवाल और खेत लॉग में सेव',
    ],
    ctaEn: 'Try Leaf Scanner',
    ctaHi: 'रोग स्कैनर खोलें',
    accent: 'amber',
  },
  {
    id: 'assistant',
    route: '/my-crops',
    badgeEn: 'LangGraph + Memory',
    badgeHi: 'LangGraph + मेमोरी',
    titleEn: 'Personal AI Crop Assistant',
    titleHi: 'व्यक्तिगत AI फसल सहायक',
    descEn:
      'A dedicated agronomist for every crop powered by LangGraph and Gemini Flash Lite with MongoDB conversation memory, voice input, and photo chat.',
    descHi:
      'हर फसल के लिए LangGraph और Gemini Flash Lite आधारित विशेषज्ञ, जिसे आपके खेत, मौसम, खाद और पिछली जांच की पूरी जानकारी रहती है।',
    highlightsEn: [
      'Reads live field GPS weather, soil, alerts & diagnoses',
      'Hindi & English voice input + leaf photo attachment',
      '1-tap action pills to log tasks or update crop stage',
    ],
    highlightsHi: [
      'लाइव खेत मौसम, मिट्टी, अलर्ट और जांच संदर्भ से जुड़ा',
      'हिंदी-अंग्रेजी वॉइस इनपुट और फोटो अटैचमेंट सपोर्ट',
      'एक टैप में सिंचाई लॉग करने व चरण बदलने के सुझाव',
    ],
    ctaEn: 'Meet Assistant',
    ctaHi: 'AI सहायक से पूछें',
    accent: 'green',
  },
  {
    id: 'alerts',
    route: '/alerts',
    badgeEn: '1-Hour Smart Engine',
    badgeHi: '1-घंटा स्मार्ट इंजन',
    titleEn: 'Crop & Weather Alerts',
    titleHi: 'फसल और मौसम अलर्ट',
    descEn:
      'Combines Open-Meteo rain, wind, heat, and soil metrics with crop sowing dates and diagnoses to warn you before frost, rust, or waterlogging strikes.',
    descHi:
      'Open-Meteo बारिश, हवा, तापमान और मिट्टी डेटा को आपकी फसल की अवस्था से जोड़कर समय रहते सटीक चेतावनी और बचाव सलाह देता है।',
    highlightsEn: [
      'Priority filters: High, Medium & Low urgency',
      'Category tabs: Weather, Stage, Irrigation & Health',
      'Hourly cached engine for fast load & zero DB bloat',
    ],
    highlightsHi: [
      'प्राथमिकता फ़िल्टर: उच्च, मध्यम और सामान्य',
      'मौसम, फसल अवस्था, सिंचाई व स्वास्थ्य श्रेणियां',
      'तेज़ लोडिंग के लिए प्रति घंटे कैश किया गया इंजन',
    ],
    ctaEn: 'Check Live Alerts',
    ctaHi: 'अलर्ट देखें',
    accent: 'amber',
  },
  {
    id: 'onboarding',
    route: '/my-crops/add',
    badgeEn: '4-Step Setup & Sync',
    badgeHi: '4-चरणीय सेटअप और सिंक',
    titleEn: 'Field Pinning, Auth & Sync',
    titleHi: 'खेत पिनिंग, लॉगिन और सिंक',
    descEn:
      'Onboard any plot in 4 guided steps with GPS or district selection, passwordless Google Sign-In via Firebase, MongoDB cloud sync, and local offline cache.',
    descHi:
      '4 आसान चरणों में खेत जोड़ें—GPS पिनिंग, बिना पासवर्ड Google साइन-इन, MongoDB क्लाउड सिंक और नेटवर्क न होने पर लोकल कैश बैकअप।',
    highlightsEn: [
      '1-tap Firebase Google Sign-In — zero passwords',
      'Pin exact plot coordinates with live Open-Meteo preview',
      'Supports Organic, Conventional & Mixed farming styles',
    ],
    highlightsHi: [
      'बिना पासवर्ड याद रखे एक क्लिक Google साइन-इन',
      'लाइव मौसम पूर्वावलोकन के साथ सटीक खेत पिनिंग',
      'जैविक, पारंपरिक और मिश्रित खेती के अनुसार सलाह',
    ],
    ctaEn: 'Add a Crop Field',
    ctaHi: 'नया खेत जोड़ें',
    accent: 'sky',
  },
];

export interface WorkflowStep {
  step: string;
  route: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: '01',
    route: '/login',
    titleEn: 'One-Tap Google Sign-In',
    titleHi: 'एक क्लिक Google साइन-इन',
    descEn:
      'Sign in securely via Firebase Google Auth without remembering passwords. Your farmer profile, district, and past crop chats restore automatically from MongoDB.',
    descHi:
      'बिना पासवर्ड के सुरक्षित Google लॉगिन करें। आपका किसान प्रोफ़ाइल, जिला और पिछली चैट MongoDB से तुरंत वापस आ जाती हैं।',
  },
  {
    step: '02',
    route: '/my-crops/add',
    titleEn: 'Register Crop & Pin Field',
    titleHi: 'फसल जोड़ें और खेत पिन करें',
    descEn:
      'Complete the 4-step wizard: pick from 10 Bihar crops (or custom), enter land size in Bigha/Katha/Acre, pin plot GPS, and set soil, drainage & irrigation.',
    descHi:
      '4 चरणों में फसल, किस्म, बीघा/कट्ठा/एकड़ रकबा, खेत की GPS लोकेशन, मिट्टी, जल निकासी और सिंचाई स्रोत दर्ज करें।',
  },
  {
    step: '03',
    route: '/diagnosis',
    titleEn: 'Track Alerts & Scan Leaves',
    titleHi: 'अलर्ट देखें और पत्ती स्कैन करें',
    descEn:
      'Check hourly Open-Meteo weather & topsoil moisture alerts on your Dashboard, or capture any leaf symptom for instant Gemini Vision disease guidance.',
    descHi:
      'डैशबोर्ड पर लाइव मिट्टी नमी व मौसम अलर्ट देखें, या किसी भी पत्ती की फोटो अपलोड कर तुरंत रोग जांच प्राप्त करें।',
  },
  {
    step: '04',
    route: '/my-crops',
    titleEn: 'Chat & Log Field Actions',
    titleHi: 'AI से पूछें और कार्य दर्ज करें',
    descEn:
      'Open your crop’s LangGraph AI Assistant to ask questions by voice or text in Hindi/English, then log irrigation, fertilizer, or stage updates in one tap.',
    descHi:
      'हिंदी या अंग्रेजी में बोलकर या लिखकर अपने फसल सहायक से पूछें और एक टैप में सिंचाई व खाद का रिकॉर्ड अपडेट करें।',
  },
];

export interface TechStackPillar {
  labelEn: string;
  labelHi: string;
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
}

export const TECH_PILLARS: TechStackPillar[] = [
  {
    labelEn: 'Open-Meteo Telemetry',
    labelHi: 'Open-Meteo मौसम टेलीमेट्री',
    titleEn: 'Hyper-Local Weather & Root Moisture',
    titleHi: 'सटीक मौसम, मिट्टी नमी और ET₀',
    detailEn:
      'Pulls live geocoded forecasts, 0–7 cm & 7–28 cm volumetric topsoil moisture, soil temperature, and FAO evapotranspiration (ET₀), cached every 15 minutes.',
    detailHi:
      'गांव/ब्लॉक के अनुसार लाइव पूर्वानुमान, 0–7 सेमी व 7–28 सेमी मिट्टी की नमी, तापमान और ET₀ डेटा, जो 15 मिनट के लिए कैश रहता है।',
  },
  {
    labelEn: 'Google Gemini Vision',
    labelHi: 'Google Gemini विज़न',
    titleEn: 'Bandwidth-Friendly Leaf Diagnostics',
    titleHi: 'कम डेटा में तेज़ पत्ती रोग जांच',
    detailEn:
      'Browser-side photo compression trims uploads before Gemini 3.5 Flash Lite analyzes plant health, non-crop rejection, severity, and preventive remedies.',
    detailHi:
      'अपलोड से पहले ब्राउज़र में फोटो कम्प्रेशन होता है, फिर Gemini 3.5 Flash Lite रोग के लक्षण, गंभीरता और सुरक्षित उपचार बताता है।',
  },
  {
    labelEn: 'LangGraph + Checkpointer',
    labelHi: 'LangGraph + मेमोरी',
    titleEn: 'Context-Aware Agronomist Agent',
    titleHi: 'संदर्भ-युक्त व्यक्तिगत कृषि एजेंट',
    detailEn:
      'Stateful LangGraph pipeline streams answers with access to your crop stage, soil pH, weather, alerts, and saved diagnoses—persisted via MongoDB checkpointer.',
    detailHi:
      'LangGraph पाइपलाइन आपकी फसल की अवस्था, मिट्टी pH, मौसम, अलर्ट और पिछली जांच के आधार पर MongoDB मेमोरी के साथ सटीक जवाब देती है।',
  },
  {
    labelEn: 'Firebase + MongoDB Sync',
    labelHi: 'Firebase + MongoDB सिंक',
    titleEn: 'Resilient Cloud & Local Storage',
    titleHi: 'सुरक्षित क्लाउड व ऑफ़लाइन बैकअप',
    detailEn:
      'One-tap Firebase Google login syncs fields, activities, diagnoses, and chats to MongoDB while preserving an automatic local cache fallback.',
    detailHi:
      'Firebase Google साइन-इन से खेत, गतिविधियां, रोग रिपोर्ट और चैट MongoDB में सिंक होते हैं और नेटवर्क न होने पर लोकल कैश काम करता है।',
  },
];

export interface FaqEntry {
  qEn: string;
  qHi: string;
  aEn: string;
  aHi: string;
}

export const WEBSITE_FAQS: FaqEntry[] = [
  {
    qEn: 'Do I need to remember a username or password?',
    qHi: 'क्या मुझे कोई यूज़रनेम या पासवर्ड याद रखना होगा?',
    aEn: 'No. KrishiIQ uses one-tap Google Sign-In powered by Firebase Authentication, so you can access your synced farm profile, crops, and AI chats instantly.',
    aHi: 'नहीं। KrishiIQ में Firebase द्वारा सुरक्षित एक-क्लिक Google साइन-इन है, जिससे आप बिना पासवर्ड याद रखे अपने खेत और चैट देख सकते हैं।',
  },
  {
    qEn: 'Does KrishiIQ support Hindi as well as English?',
    qHi: 'क्या KrishiIQ हिंदी और अंग्रेजी दोनों भाषाओं में काम करता है?',
    aEn: 'Yes. Switch between EN and हिंदी anytime from the top bar or profile settings. Crop names, weather guidance, Gemini leaf diagnoses, and LangGraph assistant replies all support clear Devanagari Hindi.',
    aHi: 'हाँ। ऊपर दिए गए बटन या प्रोफ़ाइल से कभी भी EN और हिंदी बदलें। फसल के नाम, मौसम सलाह, रोग रिपोर्ट और AI सहायक सभी हिंदी में उपलब्ध हैं।',
  },
  {
    qEn: 'Can I track land in Bihar units like Bigha and Katha?',
    qHi: 'क्या मैं अपनी ज़मीन बीघा और कट्ठा जैसी बिहार की इकाइयों में जोड़ सकता हूँ?',
    aEn: 'Yes. You can enter and view cultivated land in Acre, Hectare, Bigha (1 Acre = 1.6 Bigha), Katha (1 Acre = 32 Katha), or Decimal across your dashboard and crop cards.',
    aHi: 'हाँ। आप डैशबोर्ड और फसल कार्ड में एकड़, हेक्टेयर, बीघा (1 एकड़ = 1.6 बीघा), कट्ठा (1 एकड़ = 32 कट्ठा) या डिसमिल चुन सकते हैं।',
  },
  {
    qEn: 'How does the Leaf Diagnosis work on slow village internet?',
    qHi: 'गांव के धीमे इंटरनेट पर पत्ती रोग स्कैन कैसे काम करता है?',
    aEn: 'Before uploading, KrishiIQ automatically resizes and compresses the crop photo in your browser (under 2 MB) and offers an Eco token mode so Gemini Vision runs quickly on mobile networks.',
    aHi: 'फोटो भेजने से पहले KrishiIQ आपके ब्राउज़र में ही फोटो का आकार छोटा (2 MB से कम) कर देता है, जिससे मोबाइल नेटवर्क पर भी तुरंत जांच हो सके।',
  },
  {
    qEn: 'What makes the AI Crop Assistant different from generic chatbots?',
    qHi: 'AI फसल सहायक सामान्य चैटबॉट से अलग कैसे है?',
    aEn: 'Each crop gets its own LangGraph assistant connected to that plot’s variety, sowing date, 8-stage timeline, soil drainage, Open-Meteo topsoil moisture, active alerts, and saved leaf diagnoses.',
    aHi: 'हर फसल के लिए अलग LangGraph सहायक है जो आपकी फसल की किस्म, बुवाई की तारीख, मिट्टी, लाइव नमी, मौसम अलर्ट और रोग रिपोर्ट के आधार पर सलाह देता है।',
  },
];

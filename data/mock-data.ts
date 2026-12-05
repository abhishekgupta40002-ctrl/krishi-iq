import {
  buildStagesForStageId,
  STAGE_PROGRESS_MAP,
} from '@/lib/crop-timeline';
import { deriveCropWeatherInsights } from '@/lib/open-meteo';
import type {
  ChatMessage,
  Crop,
  CropCatalogItem,
  FarmerProfile,
  GrowthStageId,
  Season,
  WeatherData,
} from '@/types/krishi';

export function getLocalTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export const CROP_CATALOG: CropCatalogItem[] = [
  {
    key: 'wheat',
    name: 'Wheat',
    nameHi: 'गेहूं (Wheat)',
    popularVarieties: ['HD-2967', 'HD-3086', 'DBW-187', 'PBW-502', 'Sabour Samriddhi'],
    defaultSeason: 'Rabi',
    image: '/images/crop-wheat.jpg',
    typicalDurationDays: 135,
    cultivationMethod: 'Zero-Tillage / Line Sowing',
  },
  {
    key: 'mustard',
    name: 'Mustard',
    nameHi: 'सरसों (Mustard)',
    popularVarieties: ['Pusa Bold', 'Varuna (T-59)', 'RH-749', 'Rajendra Suflam'],
    defaultSeason: 'Rabi',
    image: '/images/crop-mustard.jpg',
    typicalDurationDays: 115,
    cultivationMethod: 'Line Sowing on Raised Beds',
  },
  {
    key: 'potato',
    name: 'Potato',
    nameHi: 'आलू (Potato)',
    popularVarieties: ['Kufri Jyoti', 'Kufri Pukhraj', 'Kufri Sindhuri', 'Kufri Chandramukhi'],
    defaultSeason: 'Rabi',
    image: '/images/crop-potato.jpg',
    typicalDurationDays: 95,
    cultivationMethod: 'Ridge & Furrow Planting',
  },
  {
    key: 'rice',
    name: 'Rice (Paddy)',
    nameHi: 'धान (Rice)',
    popularVarieties: ['Swarna (MTU-7029)', 'Rajendra Mahsuri', 'Sabour Shree', 'Sita'],
    defaultSeason: 'Kharif',
    image: '/images/crop-rice.jpg',
    typicalDurationDays: 130,
    cultivationMethod: 'SRI / Puddled Transplanting',
  },
  {
    key: 'maize',
    name: 'Maize',
    nameHi: 'मक्का (Maize)',
    popularVarieties: ['Rabi Maize (DHM-117)', 'Suwan', 'Shaktiman-4', 'Pioneers P3396'],
    defaultSeason: 'Rabi',
    image: '/images/crop-maize.jpg',
    typicalDurationDays: 120,
    cultivationMethod: 'Ridge Sowing',
  },
  {
    key: 'lentils',
    name: 'Lentils (Masoor)',
    nameHi: 'मसूर (Lentils)',
    popularVarieties: ['HUL-57', 'Arun (PL-77-12)', 'KLS-218', 'Pusa Vaibhav'],
    defaultSeason: 'Rabi',
    image: '/images/crop-lentils.jpg',
    typicalDurationDays: 115,
    cultivationMethod: 'Line Sowing / Paira Cropping',
  },
  {
    key: 'sugarcane',
    name: 'Sugarcane',
    nameHi: 'गन्ना (Sugarcane)',
    popularVarieties: ['Co-0238', 'BO-154', 'CoLk-94184', 'Rajendra Ganna-1'],
    defaultSeason: 'Kharif',
    image: '/images/crop-sugarcane.svg',
    typicalDurationDays: 300,
    cultivationMethod: 'Trench Planting',
  },
  {
    key: 'makhana',
    name: 'Makhana (Foxnut)',
    nameHi: 'मखाना (Makhana)',
    popularVarieties: ['Swarna Vaidehi', 'Sabour Makhana-1', 'Local Mithila Selection'],
    defaultSeason: 'Zaid',
    image: '/images/crop-makhana.jpg',
    typicalDurationDays: 170,
    cultivationMethod: 'Shallow Field / Pond Cultivation',
  },
  {
    key: 'litchi',
    name: 'Shahi Litchi',
    nameHi: 'शाही लीची (Litchi)',
    popularVarieties: ['Shahi', 'China', 'Bedana', 'Gandaki Sampada'],
    defaultSeason: 'Zaid',
    image: '/images/crop-litchi.jpg',
    typicalDurationDays: 140,
    cultivationMethod: 'Orchard Drip & Basin Management',
  },
  {
    key: 'vegetables',
    name: 'Vegetables',
    nameHi: 'सब्जियां (Vegetables)',
    popularVarieties: ['Pusa Snowball Cauliflower', 'Pusa Purple Brinjal', 'Kashi Vishesh Tomato'],
    defaultSeason: 'Rabi',
    image: '/images/crop-vegetables.jpg',
    typicalDurationDays: 85,
    cultivationMethod: 'Raised Bed & Mulching',
  },
];

export const DEFAULT_FARMER_PROFILE: FarmerProfile = {
  name: 'Farmer',
  mobile: '',
  email: '',
  village: 'Bihta',
  block: 'Bihta',
  district: 'Patna',
  state: 'Bihar',
  totalLand: 0,
  preferredUnit: 'Acre',
  preferredLanguage: 'en',
  avatarInitials: 'FM',
  notifications: {
    weatherAlerts: true,
    irrigationReminders: true,
    fertilizerSchedule: true,
    diseaseAlerts: true,
    dailySummary: true,
  },
};

export { buildStagesForStageId };

export const INITIAL_CROPS: Crop[] = [
  {
    id: 'crop-wheat-patna',
    cropKey: 'wheat',
    name: 'Wheat',
    nameHi: 'गेहूं',
    variety: 'HD-2967',
    fieldName: 'Purab Tola Plot',
    image: '/images/crop-wheat.jpg',
    landSize: 2.5,
    landUnit: 'Acre',
    season: 'Rabi',
    sowingDate: '2026-11-08',
    estimatedHarvestDate: '2027-03-22',
    cultivationMethod: 'Zero-Tillage Line Sowing',
    previousCrop: 'Rice (Swarna)',
    currentStageId: 'vegetative',
    currentStageName: 'Vegetative Growth (CRI / Tillering)',
    lifecycleProgress: 38,
    healthStatus: 'healthy',
    nextActivity: 'Check soil moisture & apply 1st Urea top-dressing',
    location: {
      state: 'Bihar',
      district: 'Patna',
      block: 'Bihta',
      village: 'Bihta',
      soilType: 'Indo-Gangetic Alluvial Loam',
      soilPh: '7.1',
      drainage: 'Moderate drainage (Drains in 1–2 days)',
      floodSusceptibility: 'Moderate (Occasional monsoon waterlogging)',
    },
    conditions: {
      irrigationSource: 'Borewell / Tubewell',
      irrigationMethod: 'Flood / Surface Basin',
      waterAvailability: 'Adequate (Scheduled / Shared)',
      lastIrrigationDate: '2026-11-29',
      fertilizersApplied: ['DAP (Phosphorus)', 'MOP (Potash)'],
      lastFertilizerDate: '2026-11-08',
      previousPesticide: 'None',
      existingSymptoms: 'None visible (Healthy crop)',
      cropCondition: 'Good',
      budget: '₹18,000 / acre',
      farmingPreference: 'Conventional',
    },
    management: {
      irrigation: {
        lastIrrigation: '29 Nov 2026 (CRI Stage)',
        nextRecommended: '12 Dec 2026 (Wait if 6 Dec rain > 12mm)',
        waterRequirement: '45–50 mm light basin irrigation',
        soilMoistureStatus: 'Optimal',
        soilMoisturePercent: 68,
        moistureHistory: [
          { day: '1 Dec', moisture: 78, optimal: 65 },
          { day: '2 Dec', moisture: 75, optimal: 65 },
          { day: '3 Dec', moisture: 72, optimal: 65 },
          { day: '4 Dec', moisture: 70, optimal: 65 },
          { day: '5 Dec', moisture: 68, optimal: 65 },
        ],
      },
      fertilizer: {
        history: 'Basal DAP (50 kg/acre) + MOP (20 kg/acre) at sowing',
        upcomingApplication: 'Urea Split Dose #1 (35 kg/acre) + Zinc check',
        upcomingDate: '8 Dec 2026 (after light rain settles)',
        npkRecommendation: '120 : 60 : 40 kg/ha NPK split across CRI & booting',
        nutrients: [
          { name: 'Nitrogen (N)', current: 54, target: 100, unit: '%' },
          { name: 'Phosphorus (P)', current: 86, target: 100, unit: '%' },
          { name: 'Potassium (K)', current: 82, target: 100, unit: '%' },
        ],
      },
      pestDisease: {
        statusText: 'Healthy vegetative stand; no active rust or blight detected.',
        potentialRisks: ['Yellow Stripe Rust in cool humid pockets', 'Phalaris minor (Mandusi) weed competition'],
        preventiveTip: 'Inspect field borders in early morning dew for yellow leaf streaks.',
      },
      weatherImpact: {
        upcomingWeather: 'Light rain (70% chance) on 6 Dec followed by cool morning mist.',
        risks: ['Localized ponding in low corners if bund outlets are blocked'],
        precautions: ['Clear outer drainage channel today', 'Delay Urea broadcast until surface water drains'],
      },
      harvestPrep: {
        window: 'Mid to Late March 2027 (130–140 DAS)',
        estimatedYield: '18–21 Quintals / Acre (Illustrative)',
        checklist: [
          { id: 'w-h1', text: 'Verify golden straw & hard grain bite test', done: false },
          { id: 'w-h2', text: 'Stop irrigation 12 days before harvest', done: false },
          { id: 'w-h3', text: 'Arrange clean tarpaulin sheets & moisture check', done: false },
        ],
      },
    },
    recommendations: [
      {
        id: 'rec-w1',
        title: 'Clear outer drainage bund before Sunday rain',
        reason: '70% rainfall probability forecast for 6 Dec in Patna district could cause mild pooling.',
        priority: 'high',
        timing: 'Today, Before 4:00 PM',
        completed: false,
        category: 'weather',
      },
      {
        id: 'rec-w2',
        title: 'Prepare Urea split dose (35 kg/acre)',
        reason: 'Active tillering at 27 days after sowing responds strongly to nitrogen once soil settles.',
        priority: 'medium',
        timing: '7–8 Dec 2026',
        completed: false,
        category: 'fertilizer',
      },
      {
        id: 'rec-w3',
        title: 'Scout for Phalaris minor weeds between rows',
        reason: 'Early manual weeding protects tillers before canopy closure.',
        priority: 'low',
        timing: 'This week',
        completed: true,
        category: 'general',
      },
    ],
    stages: buildStagesForStageId('vegetative', '2026-11-08', '2027-03-22', 'Wheat'),
    activities: [
      {
        id: 'act-w1',
        cropId: 'crop-wheat-patna',
        type: 'irrigation',
        title: 'CRI Stage First Irrigation Completed',
        description: 'Applied light 45mm tubewell irrigation across 2.5 acres.',
        date: '2026-11-29',
        time: '07:30 AM',
      },
      {
        id: 'act-w2',
        cropId: 'crop-wheat-patna',
        type: 'task',
        title: 'Early Weed Scouting Done',
        description: 'Checked eastern bund rows; minor broadleaf weeds cleared manually.',
        date: '2026-12-02',
        time: '09:15 AM',
      },
      {
        id: 'act-w3',
        cropId: 'crop-wheat-patna',
        type: 'fertilizer',
        title: 'Basal DAP & MOP Applied at Sowing',
        description: 'Drilled 50 kg DAP and 20 kg MOP per acre along seed rows.',
        date: '2026-11-08',
        time: '08:00 AM',
      },
    ],
  },
  {
    id: 'crop-mustard-patna',
    cropKey: 'mustard',
    name: 'Mustard',
    nameHi: 'सरसों',
    variety: 'Pusa Bold',
    fieldName: 'Sone Canal Strip',
    image: '/images/crop-mustard.jpg',
    landSize: 1.5,
    landUnit: 'Acre',
    season: 'Rabi',
    sowingDate: '2026-10-20',
    estimatedHarvestDate: '2027-02-14',
    cultivationMethod: 'Line Sowing on Raised Beds',
    previousCrop: 'Maize',
    currentStageId: 'flowering',
    currentStageName: 'Flowering & Pod Initiation',
    lifecycleProgress: 56,
    healthStatus: 'attention',
    nextActivity: 'Inspect flower buds for mustard aphid (Maho) clusters',
    location: {
      state: 'Bihar',
      district: 'Patna',
      block: 'Bihta',
      village: 'Bihta',
      soilType: 'Sandy Loam (Balusundari)',
      soilPh: '7.3',
      drainage: 'Well-drained (Water drains within hours)',
      floodSusceptibility: 'Low (Elevated / Safe from floods)',
    },
    conditions: {
      irrigationSource: 'Canal (Sone / Gandak / Kosi)',
      irrigationMethod: 'Furrow / Ridge Irrigation',
      waterAvailability: 'Adequate (Scheduled / Shared)',
      lastIrrigationDate: '2026-11-24',
      fertilizersApplied: ['Urea (Nitrogen)', 'SSP (Single Super Phosphate)'],
      lastFertilizerDate: '2026-11-25',
      previousPesticide: 'Neem oil 1500 ppm preventive spray',
      existingSymptoms: 'Mild aphid colonies spotted near field edge',
      cropCondition: 'Needs Attention',
      budget: '₹11,500 / acre',
      farmingPreference: 'Mixed',
    },
    management: {
      irrigation: {
        lastIrrigation: '24 Nov 2026 (Pre-flowering)',
        nextRecommended: '15 Dec 2026 (Pod-filling stage)',
        waterRequirement: '35 mm light furrow irrigation',
        soilMoistureStatus: 'Moderate',
        soilMoisturePercent: 56,
        moistureHistory: [
          { day: '1 Dec', moisture: 64, optimal: 58 },
          { day: '2 Dec', moisture: 62, optimal: 58 },
          { day: '3 Dec', moisture: 60, optimal: 58 },
          { day: '4 Dec', moisture: 58, optimal: 58 },
          { day: '5 Dec', moisture: 56, optimal: 58 },
        ],
      },
      fertilizer: {
        history: 'SSP + Sulphur basal + 1st Urea top-dress on 25 Nov',
        upcomingApplication: 'Foliar Boron (0.2%) if pod setting looks sparse',
        upcomingDate: '12 Dec 2026',
        npkRecommendation: '80 : 40 : 40 kg/ha NPK + 20 kg Sulphur for oil content',
        nutrients: [
          { name: 'Nitrogen (N)', current: 84, target: 100, unit: '%' },
          { name: 'Sulphur (S)', current: 78, target: 100, unit: '%' },
          { name: 'Boron (B)', current: 64, target: 100, unit: '%' },
        ],
      },
      pestDisease: {
        statusText: 'Mild mustard aphid (Lipaphis erysimi) alert along south-west border.',
        potentialRisks: ['Mustard Aphid (Maho) sap sucking during cloudy spells', 'Alternaria leaf blight after rain'],
        preventiveTip: 'Place yellow sticky traps & spray neem oil in evening to protect honeybees.',
      },
      weatherImpact: {
        upcomingWeather: 'Cloudy humidity rise on 6–7 Dec increases aphid & blight pressure.',
        risks: ['Cloudy warm humidity favors rapid aphid multiplication'],
        precautions: ['Inspect 10 plants per row after Sunday rain', 'Avoid midday spraying while bees forage'],
      },
      harvestPrep: {
        window: '10–20 February 2027',
        estimatedYield: '6.5–8.0 Quintals / Acre (Illustrative)',
        checklist: [
          { id: 'm-h1', text: 'Wait until 75–80% siliquae (pods) turn yellow', done: false },
          { id: 'm-h2', text: 'Harvest early morning to minimize pod shattering', done: false },
        ],
      },
    },
    recommendations: [
      {
        id: 'rec-m1',
        title: 'Inspect upper mustard shoots for aphids (Maho)',
        reason: 'Rising humidity before 6 Dec rain often triggers aphid spikes on tender buds.',
        priority: 'high',
        timing: 'Today, 04:00 PM',
        completed: false,
        category: 'pest',
      },
      {
        id: 'rec-m2',
        title: 'Install 6–8 yellow sticky traps per acre',
        reason: 'Low-cost early monitoring without harming pollinators during flowering.',
        priority: 'medium',
        timing: 'Tomorrow Morning',
        completed: false,
        category: 'pest',
      },
    ],
    stages: buildStagesForStageId('flowering', '2026-10-20', '2027-02-14', 'Mustard'),
    activities: [
      {
        id: 'act-m1',
        cropId: 'crop-mustard-patna',
        type: 'observation',
        title: 'Noticed mild aphid clusters on southern border',
        description: 'Observed ~15–20 aphids on 3 border flower stalks; monitoring closely.',
        date: '2026-12-03',
        time: '04:30 PM',
      },
      {
        id: 'act-m2',
        cropId: 'crop-mustard-patna',
        type: 'fertilizer',
        title: 'Applied 2nd Nitrogen Top-Dressing',
        description: '25 kg Urea/acre applied evenly along ridges after irrigation.',
        date: '2026-11-25',
        time: '08:15 AM',
      },
    ],
  },
  {
    id: 'crop-potato-patna',
    cropKey: 'potato',
    name: 'Potato',
    nameHi: 'आलू',
    variety: 'Kufri Jyoti',
    fieldName: 'Paschim Bari',
    image: '/images/crop-potato.jpg',
    landSize: 1.5,
    landUnit: 'Acre',
    season: 'Rabi',
    sowingDate: '2026-11-01',
    estimatedHarvestDate: '2027-02-05',
    cultivationMethod: 'Ridge & Furrow Planting',
    previousCrop: 'Vegetables',
    currentStageId: 'development',
    currentStageName: 'Tuber Initiation & Bulking',
    lifecycleProgress: 48,
    healthStatus: 'risk',
    nextActivity: 'Check lower leaves for Late Blight water-soaked spots',
    location: {
      state: 'Bihar',
      district: 'Patna',
      block: 'Bihta',
      village: 'Bihta',
      soilType: 'Indo-Gangetic Alluvial Loam',
      soilPh: '6.6',
      drainage: 'Moderate drainage (Drains in 1–2 days)',
      floodSusceptibility: 'Moderate (Occasional monsoon waterlogging)',
    },
    conditions: {
      irrigationSource: 'Borewell / Tubewell',
      irrigationMethod: 'Furrow / Ridge Irrigation',
      waterAvailability: 'Abundant (Available anytime)',
      lastIrrigationDate: '2026-12-01',
      fertilizersApplied: ['DAP (Phosphorus)', 'MOP (Potash)', 'Urea (Nitrogen)', 'Vermicompost / FYM (Gobar Khad)'],
      lastFertilizerDate: '2026-11-26',
      previousPesticide: 'Mancozeb preventive spray 10 days ago',
      existingSymptoms: 'Brown or black circular spots',
      cropCondition: 'Needs Attention',
      budget: '₹32,000 / acre',
      farmingPreference: 'Conventional',
    },
    management: {
      irrigation: {
        lastIrrigation: '1 Dec 2026 (Light furrow)',
        nextRecommended: 'Hold irrigation until 10 Dec (rain expected 6 Dec)',
        waterRequirement: 'Keep furrow bottom moist only — never submerge ridges',
        soilMoistureStatus: 'Optimal',
        soilMoisturePercent: 74,
        moistureHistory: [
          { day: '1 Dec', moisture: 80, optimal: 70 },
          { day: '2 Dec', moisture: 78, optimal: 70 },
          { day: '3 Dec', moisture: 77, optimal: 70 },
          { day: '4 Dec', moisture: 75, optimal: 70 },
          { day: '5 Dec', moisture: 74, optimal: 70 },
        ],
      },
      fertilizer: {
        history: 'Earthing-up completed with Urea + Potash split on 26 Nov',
        upcomingApplication: 'No heavy Nitrogen now — focus on foliar Potassium/Micronutrients',
        upcomingDate: '14 Dec 2026',
        npkRecommendation: '150 : 80 : 100 kg/ha NPK for uniform tuber sizing',
        nutrients: [
          { name: 'Nitrogen (N)', current: 88, target: 100, unit: '%' },
          { name: 'Phosphorus (P)', current: 84, target: 100, unit: '%' },
          { name: 'Potassium (K)', current: 76, target: 100, unit: '%' },
        ],
      },
      pestDisease: {
        statusText: 'Watch closely: humid mist + Sunday rain elevates Late Blight risk.',
        potentialRisks: ['Early / Late Blight (Jhulsa) in cool wet fog', 'Cutworm near exposed ridge tops'],
        preventiveTip: 'Upload leaf photo in Diagnosis if dark water-soaked margins with white underside halo appear.',
      },
      weatherImpact: {
        upcomingWeather: '78% humidity & rain on 6 Dec followed by cool morning fog on 7 Dec.',
        risks: ['High fungal blight progression window (12–22°C + leaf wetness)'],
        precautions: ['Pause furrow irrigation immediately', 'Ensure ridge ends drain cleanly into side trench'],
      },
      harvestPrep: {
        window: 'Early February 2027 (90–100 DAS)',
        estimatedYield: '95–110 Quintals / Acre (Illustrative)',
        checklist: [
          { id: 'p-h1', text: 'Dehaulming (cut vines) 10 days before digging for skin curing', done: false },
          { id: 'p-h2', text: 'Grade & shade-cure tubers for 4–5 days before cold storage', done: false },
        ],
      },
    },
    recommendations: [
      {
        id: 'rec-p1',
        title: 'Scan suspected lower potato leaves with Diagnosis',
        reason: 'High humidity and upcoming fog create high Late Blight (Jhulsa) risk at tuber bulking.',
        priority: 'high',
        timing: 'Today Morning',
        completed: false,
        category: 'pest',
      },
      {
        id: 'rec-p2',
        title: 'Skip scheduled furrow irrigation this week',
        reason: '70% rainfall forecast on 6 Dec will supply moisture; excess water harms tubers.',
        priority: 'high',
        timing: 'Until 10 Dec',
        completed: false,
        category: 'irrigation',
      },
    ],
    stages: buildStagesForStageId('development', '2026-11-01', '2027-02-05', 'Potato'),
    activities: [
      {
        id: 'act-p1',
        cropId: 'crop-potato-patna',
        type: 'diagnosis',
        title: 'Preventive Leaf Inspection Logged',
        description: 'Observed 2–3 lower leaves with small brown spots in shaded corner.',
        date: '2026-12-04',
        time: '10:20 AM',
      },
      {
        id: 'act-p2',
        cropId: 'crop-potato-patna',
        type: 'irrigation',
        title: 'Light Furrow Irrigation',
        description: 'Applied 30mm water in alternate furrows only.',
        date: '2026-12-01',
        time: '06:45 AM',
      },
      {
        id: 'act-p3',
        cropId: 'crop-potato-patna',
        type: 'fertilizer',
        title: 'Earthing-Up + Potash & Urea Top-Dress',
        description: 'Raised soil ridges to cover developing tubers and support bulking.',
        date: '2026-11-26',
        time: '09:00 AM',
      },
    ],
  },
];

export const INITIAL_CHAT_MESSAGES: Record<string, ChatMessage[]> = {
  'crop-wheat-patna': [
    {
      id: 'msg-w-init',
      role: 'assistant',
      timestamp: '08:30 AM',
      content:
        'Namaste Ramesh ji! I have reviewed your **Wheat (HD-2967)** in **Purab Tola Plot (2.5 Acres, Bihta)**.\n\nYour crop is at **Day 27 — Vegetative / CRI Tillering Stage**, with healthy soil moisture (68%). With **light rain (70% chance) expected tomorrow in Patna**, today is a great day to check outer drainage before applying your first Nitrogen top-dressing.',
      structured: {
        summary: 'Tillering Stage · 38% Lifecycle Complete · Moisture Optimal',
        actions: [
          'Clear drainage channels along field bunds before 6 Dec rain.',
          'Hold Urea broadcast until Monday/Tuesday when soil is walkable.',
        ],
        caution: 'Do not irrigate today—upcoming rain will naturally maintain moisture.',
      },
      followUps: [
        'Should I irrigate my crop today?',
        'When should I apply fertilizer?',
        'How will rainfall affect my crop?',
      ],
    },
  ],
  'crop-mustard-patna': [
    {
      id: 'msg-m-init',
      role: 'assistant',
      timestamp: '08:35 AM',
      content:
        'Namaste Ramesh ji! Your **Mustard (Pusa Bold)** in **Sone Canal Strip (1.5 Acres)** is in **Flowering & Pod Initiation (Day 46)**.\n\nSince mild aphid clusters were noted on the southern border and humidity will rise tomorrow, watch apical buds carefully and keep bee-friendly practices in mind.',
      followUps: [
        'Why are my crop leaves turning yellow?',
        'Should I irrigate my crop today?',
        'How can I improve crop yield?',
      ],
    },
  ],
  'crop-potato-patna': [
    {
      id: 'msg-p-init',
      role: 'assistant',
      timestamp: '08:40 AM',
      content:
        'Namaste Ramesh ji! Your **Potato (Kufri Jyoti)** in **Paschim Bari (1.5 Acres)** is in **Tuber Initiation & Bulking (Day 34)**.\n\nBecause cool morning mist follows tomorrow’s rain, Late Blight (Jhulsa) risk is elevated. Keep furrows drained and monitor lower leaves closely.',
      followUps: [
        'Why are my crop leaves turning yellow?',
        'How will rainfall affect my crop?',
        'When should I harvest my crop?',
      ],
    },
  ],
};

export interface NewCropInput {
  cropKey: string;
  name: string;
  nameHi: string;
  variety: string;
  season: Season;
  sowingDate: string;
  currentStageId: GrowthStageId;
  cultivationMethod: string;
  expectedHarvestDate?: string;
  previousCrop?: string;
  image?: string;
  fieldName: string;
  landSize: number;
  landUnit: Crop['landUnit'];
  state: string;
  district: string;
  block: string;
  village: string;
  latitude?: number;
  longitude?: number;
  pinnedLabel?: string;
  soilType: string;
  soilPh: string;
  drainage: string;
  floodSusceptibility: string;
  irrigationSource: string;
  irrigationMethod: string;
  waterAvailability: string;
  lastIrrigationDate: string;
  fertilizersApplied: string[];
  lastFertilizerDate: string;
  previousPesticide: string;
  existingSymptoms: string;
  cropCondition: string;
  budget?: string;
  farmingPreference: 'Organic' | 'Conventional' | 'Mixed';
}

export function createCropFromWizard(
  input: NewCropInput,
  referenceDate: string,
  liveWeather?: WeatherData | null
): Crop {
  const catalogMatch = CROP_CATALOG.find(
    (c) => c.key === input.cropKey || c.name.toLowerCase() === input.name.toLowerCase()
  );
  const image = input.image || catalogMatch?.image || '/images/crop-wheat.jpg';
  const durationDays = catalogMatch?.typicalDurationDays ?? 120;

  let harvestDate = input.expectedHarvestDate;
  if (!harvestDate) {
    const sow = new Date(`${input.sowingDate}T00:00:00`);
    const safeSow = Number.isNaN(sow.getTime()) ? new Date(`${referenceDate}T00:00:00`) : sow;
    harvestDate = new Date(safeSow.getTime() + durationDays * 86400000).toISOString().slice(0, 10);
  }

  const stageMeta = STAGE_PROGRESS_MAP[input.currentStageId] ?? STAGE_PROGRESS_MAP.vegetative;
  const healthStatus: Crop['healthStatus'] =
    input.cropCondition === 'Stressed'
      ? 'risk'
      : input.cropCondition === 'Needs Attention' ||
          (input.existingSymptoms &&
            input.existingSymptoms !== 'None visible (Healthy crop)' &&
            input.existingSymptoms !== "I don't know")
        ? 'attention'
        : 'healthy';

  const id = `crop-${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

  const draftCrop: Crop = {
    id,
    cropKey: catalogMatch?.key ?? 'custom',
    name: input.name,
    nameHi: input.nameHi || input.name,
    variety: input.variety || 'Local Improved Selection',
    fieldName: input.fieldName,
    image,
    landSize: input.landSize,
    landUnit: input.landUnit,
    season: input.season,
    sowingDate: input.sowingDate,
    estimatedHarvestDate: harvestDate,
    cultivationMethod: input.cultivationMethod || 'Line Sowing',
    previousCrop: input.previousCrop || 'Not specified',
    currentStageId: input.currentStageId,
    currentStageName: stageMeta.name,
    lifecycleProgress: stageMeta.pct,
    healthStatus,
    nextActivity:
      healthStatus === 'healthy'
        ? `Monitor soil moisture & ${stageMeta.name.toLowerCase()} progress`
        : `Inspect ${input.name} leaves for reported symptoms`,
    location: {
      state: input.state || 'Bihar',
      district: input.district,
      block: input.block,
      village: input.village,
      ...(typeof input.latitude === 'number' && typeof input.longitude === 'number'
        ? {
            latitude: Number(input.latitude.toFixed(4)),
            longitude: Number(input.longitude.toFixed(4)),
          }
        : {}),
      ...(input.pinnedLabel ? { pinnedLabel: input.pinnedLabel } : {}),
      soilType: input.soilType,
      soilPh: input.soilPh || "I don't know",
      drainage: input.drainage,
      floodSusceptibility: input.floodSusceptibility,
    },
    conditions: {
      irrigationSource: input.irrigationSource,
      irrigationMethod: input.irrigationMethod,
      waterAvailability: input.waterAvailability,
      lastIrrigationDate: input.lastIrrigationDate || "I don't know",
      fertilizersApplied: input.fertilizersApplied.length
        ? input.fertilizersApplied
        : ["I don't know"],
      lastFertilizerDate: input.lastFertilizerDate || "I don't know",
      previousPesticide: input.previousPesticide || 'None',
      existingSymptoms: input.existingSymptoms || 'None visible (Healthy crop)',
      cropCondition: input.cropCondition || 'Good',
      budget: input.budget,
      farmingPreference: input.farmingPreference,
    },
    management: {
      irrigation: {
        lastIrrigation: input.lastIrrigationDate || 'Not recorded',
        nextRecommended: 'Check topsoil 5 cm moisture before next cycle',
        waterRequirement: `Tailored to ${input.irrigationMethod} (${input.waterAvailability})`,
        soilMoistureStatus: healthStatus === 'risk' ? 'Low' : 'Optimal',
        soilMoisturePercent: healthStatus === 'risk' ? 46 : 66,
        moistureHistory: [
          { day: 'Day 1', moisture: 72, optimal: 65 },
          { day: 'Day 2', moisture: 70, optimal: 65 },
          { day: 'Day 3', moisture: 68, optimal: 65 },
          { day: 'Day 4', moisture: 67, optimal: 65 },
          { day: 'Today', moisture: healthStatus === 'risk' ? 46 : 66, optimal: 65 },
        ],
      },
      fertilizer: {
        history: input.fertilizersApplied.length
          ? input.fertilizersApplied.join(', ')
          : 'No prior fertilizer recorded',
        upcomingApplication:
          input.farmingPreference === 'Organic'
            ? 'Jeevamrit / Vermicompost top-dress enrichment'
            : `Balanced split top-dressing for ${stageMeta.name}`,
        upcomingDate: 'Within 5–7 days (weather permitting)',
        npkRecommendation: `Customized for ${input.soilType} in ${input.district}, ${input.state || 'Bihar'}`,
        nutrients: [
          { name: 'Nitrogen (N)', current: 64, target: 100, unit: '%' },
          { name: 'Phosphorus (P)', current: 76, target: 100, unit: '%' },
          { name: 'Potassium (K)', current: 74, target: 100, unit: '%' },
        ],
      },
      pestDisease: {
        statusText:
          healthStatus === 'healthy'
            ? `Good canopy vigor in ${input.village}; maintain weekly scouting.`
            : `Reported "${input.existingSymptoms}" — photo diagnosis recommended.`,
        potentialRisks: [
          'Weather-induced fungal leaf spots during high humidity',
          'Sap-sucking border pests during warm afternoons',
        ],
        preventiveTip: 'Inspect 10 plants across field diagonals twice a week.',
      },
      weatherImpact: {
        upcomingWeather: `Live Open-Meteo outlook tracked for ${input.village}, ${input.district}.`,
        risks: [
          input.floodSusceptibility.includes('High')
            ? 'Monitor low-lying drainage during rain spells'
            : 'Watch field moisture and humidity trends',
        ],
        precautions: [
          'Keep bund drainage outlets clear',
          'Verify rain forecast before broadcasting fertilizer',
        ],
      },
      harvestPrep: {
        window: `Estimated around ${harvestDate}`,
        estimatedYield: 'Calculated from crop duration and field profile',
        checklist: [
          { id: `${id}-c1`, text: 'Verify physiological maturity indicators', done: false },
          { id: `${id}-c2`, text: 'Stop irrigation 10–12 days before harvest', done: false },
        ],
      },
    },
    recommendations: [
      {
        id: `${id}-rec1`,
        title: `Review ${input.fieldName} drainage & moisture conditions`,
        reason: `Configured for ${input.drainage.toLowerCase()} in ${input.district}.`,
        priority: 'high',
        timing: 'Today',
        completed: false,
        category: 'weather',
      },
      {
        id: `${id}-rec2`,
        title: `Schedule ${stageMeta.name} nutrient & moisture check`,
        reason: `Supports healthy progression from ${stageMeta.name} toward harvest.`,
        priority: 'medium',
        timing: 'Within 3 days',
        completed: false,
        category: 'fertilizer',
      },
    ],
    stages: buildStagesForStageId(input.currentStageId, input.sowingDate, harvestDate, input.name),
    activities: [
      {
        id: `${id}-act1`,
        cropId: id,
        type: 'task',
        title: `Crop Registered on KrishiIQ`,
        description: `Personalized ${input.season} plan generated for ${input.name} (${input.variety || 'Standard'}) in ${input.village}, ${input.district}.`,
        date: referenceDate,
        time: 'Just now',
      },
    ],
  };

  if (liveWeather) {
    const insights = deriveCropWeatherInsights(draftCrop, liveWeather);
    draftCrop.management.irrigation.soilMoisturePercent = insights.soilMoisturePercent;
    draftCrop.management.irrigation.soilMoistureStatus = insights.soilMoistureStatus;
    draftCrop.management.irrigation.nextRecommended = insights.irrigationAdvice;
    draftCrop.management.irrigation.moistureHistory = insights.moistureHistory;
    draftCrop.management.weatherImpact = {
      upcomingWeather: insights.upcomingWeather,
      risks: insights.risks,
      precautions: insights.precautions,
    };
    if (insights.precautions[0]) {
      draftCrop.recommendations[0] = {
        ...draftCrop.recommendations[0],
        title: insights.precautions[0],
        reason: insights.upcomingWeather,
      };
    }
  }

  return draftCrop;
}

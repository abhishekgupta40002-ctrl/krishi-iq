export type Language = 'en' | 'hi';

export type LandUnit = 'Acre' | 'Hectare' | 'Katha' | 'Bigha' | 'Decimal';

export type Season = 'Kharif' | 'Rabi' | 'Zaid';

export type CropHealthStatus = 'healthy' | 'attention' | 'risk';

export type GrowthStageId =
  | 'land_preparation'
  | 'sowing'
  | 'germination'
  | 'vegetative'
  | 'flowering'
  | 'development'
  | 'maturity'
  | 'harvest';

export interface CropStageProgress {
  id: GrowthStageId;
  name: string;
  nameHi: string;
  status: 'completed' | 'current' | 'upcoming';
  estimatedDate: string;
  progressPercent: number;
  description: string;
  tip: string;
}

export interface CropRecommendation {
  id: string;
  title: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  timing: string;
  completed: boolean;
  category: 'irrigation' | 'fertilizer' | 'pest' | 'weather' | 'general';
}

export interface CropActivity {
  id: string;
  cropId: string;
  type: 'irrigation' | 'fertilizer' | 'diagnosis' | 'task' | 'observation' | 'pesticide';
  title: string;
  description: string;
  date: string;
  time: string;
  notes?: string;
}

export interface MoisturePoint {
  day: string;
  moisture: number;
  optimal: number;
}

export interface NutrientLevel {
  name: string;
  current: number;
  target: number;
  unit: string;
}

export interface HarvestChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface CropLocation {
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
}

export interface CropConditions {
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

export interface CropManagement {
  irrigation: {
    lastIrrigation: string;
    nextRecommended: string;
    waterRequirement: string;
    soilMoistureStatus: 'Optimal' | 'Moderate' | 'Low' | 'Excess';
    soilMoisturePercent: number;
    moistureHistory: MoisturePoint[];
  };
  fertilizer: {
    history: string;
    upcomingApplication: string;
    upcomingDate: string;
    npkRecommendation: string;
    nutrients: NutrientLevel[];
  };
  pestDisease: {
    statusText: string;
    potentialRisks: string[];
    preventiveTip: string;
  };
  weatherImpact: {
    upcomingWeather: string;
    risks: string[];
    precautions: string[];
  };
  harvestPrep: {
    window: string;
    estimatedYield: string;
    checklist: HarvestChecklistItem[];
  };
}

export interface Crop {
  id: string;
  cropKey: string;
  name: string;
  nameHi: string;
  variety: string;
  fieldName: string;
  image: string;
  landSize: number;
  landUnit: LandUnit;
  season: Season;
  sowingDate: string;
  estimatedHarvestDate: string;
  cultivationMethod: string;
  previousCrop?: string;
  currentStageId: GrowthStageId;
  currentStageName: string;
  lifecycleProgress: number;
  healthStatus: CropHealthStatus;
  nextActivity: string;
  archived?: boolean;
  location: CropLocation;
  conditions: CropConditions;
  management: CropManagement;
  recommendations: CropRecommendation[];
  stages: CropStageProgress[];
  activities: CropActivity[];
}

export interface NotificationPreferences {
  weatherAlerts: boolean;
  irrigationReminders: boolean;
  fertilizerSchedule: boolean;
  diseaseAlerts: boolean;
  dailySummary: boolean;
}

export interface FarmerProfile {
  name: string;
  mobile: string;
  email: string;
  village: string;
  block: string;
  district: string;
  state: string;
  totalLand: number;
  preferredUnit: LandUnit;
  preferredLanguage: Language;
  avatarInitials: string;
  photoUrl?: string;
  notifications: NotificationPreferences;
}

export type WeatherConditionCode = 'sunny' | 'partly_cloudy' | 'cloudy' | 'rain' | 'windy' | 'mist';

export interface ForecastDay {
  isoDate?: string;
  day: string;
  dateLabel: string;
  condition: string;
  conditionHi?: string;
  conditionCode: WeatherConditionCode;
  weatherCode?: number;
  highTemp: number;
  lowTemp: number;
  rainProbability: number;
  precipitationMm?: number;
  humidity: number;
  windMaxKmh?: number;
  et0Mm?: number;
}

export interface SoilMoistureHistoryPoint {
  isoDate: string;
  day: string;
  moisturePercent: number;
  moistureRaw: number;
  rootMoistureRaw?: number;
  soilTemp: number;
  rainMm: number;
}

export interface WeatherData {
  locationLabel: string;
  coordinates?: {
    latitude: number;
    longitude: number;
    resolvedName?: string;
  };
  timezone?: string;
  updatedAt?: string;
  currentTemp: number;
  feelsLike: number;
  condition: string;
  conditionHi?: string;
  conditionCode: WeatherConditionCode;
  weatherCode?: number;
  humidity: number;
  rainProbability: number;
  precipitationMm?: number;
  windSpeed: number;
  soilMoistureTopPercent?: number;
  soilMoistureRaw?: number;
  soilMoistureRootRaw?: number;
  soilTemp?: number;
  evapotranspirationMm?: number;
  recommendation: string;
  recommendationHi: string;
  isDemo: boolean;
  source?: 'open-meteo';
  forecast: ForecastDay[];
  soilMoistureHistory?: SoilMoistureHistoryPoint[];
}

export interface CropWeatherInsights {
  locationLabel: string;
  upcomingWeather: string;
  risks: string[];
  precautions: string[];
  soilMoisturePercent: number;
  soilMoistureRaw: number;
  soilTemp: number;
  et0Mm: number;
  soilMoistureStatus: 'Optimal' | 'Moderate' | 'Low' | 'Excess';
  irrigationAdvice: string;
  moistureHistory: MoisturePoint[];
  weatherChipLabel: string;
  spraySuitable: boolean;
}

export interface FarmingTask {
  id: string;
  title: string;
  cropId?: string;
  cropName: string;
  fieldName: string;
  priority: 'high' | 'medium' | 'low';
  timeLabel: string;
  category: 'irrigation' | 'inspection' | 'fertilizer' | 'weather';
  completed: boolean;
}

export interface DiagnosisImageStats {
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  resizedWidth: number;
  resizedHeight: number;
  resizedBytes: number;
}

export interface DiagnosisTokenUsage {
  promptTokens: number;
  imageTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface DiagnosisReport {
  id: string;
  cropId?: string;
  cropName: string;
  fieldName?: string;
  imageUrl: string;
  suspectedDisease: string;
  severity: 'Low' | 'Moderate' | 'High';
  confidencePercent: number;
  symptomsDescription: string;
  symptomsDuration: string;
  identifiedSymptoms: string[];
  alternativeCauses: string[];
  immediateActions: string[];
  treatmentConsiderations: string[];
  preventiveMeasures: string[];
  followUpDate: string;
  createdAt: string;
  savedToCrop?: boolean;
  summaryNote?: string;
  isHealthy?: boolean;
  modelUsed?: string;
  tokenMode?: 'eco' | 'balanced';
  imageStats?: DiagnosisImageStats;
  tokenUsage?: DiagnosisTokenUsage;
}

export type AlertPriority = 'high' | 'medium' | 'low';

export type AlertType =
  | 'rain'
  | 'wind'
  | 'heat'
  | 'waterlogging'
  | 'cold'
  | 'irrigation'
  | 'fertilizer'
  | 'stage'
  | 'harvest'
  | 'pest'
  | 'diagnosis';

export type AlertCategory =
  | 'Weather'
  | 'Crop Health'
  | 'Crop Stage'
  | 'Irrigation'
  | 'Nutrition'
  | 'Harvest';

export interface WeatherAlert {
  id: string;
  type: AlertType;
  priority: AlertPriority;
  title: string;
  affectedCrop: string;
  cropId?: string;
  expectedDateTime: string;
  dueBadge?: string;
  severity: 'Advisory' | 'Watch' | 'Warning';
  explanation: string;
  suggestedAction: string;
  sourceTag?: 'open-meteo' | 'crop-timeline' | 'soil-moisture' | 'nutrition' | 'diagnosis';
  read: boolean;
  createdAt: string;
  category: AlertCategory;
}

export interface CropAlertsSummaryCounts {
  total: number;
  unread: number;
  high: number;
  medium: number;
  low: number;
}

export type ReminderCategory =
  | 'Irrigation'
  | 'Fertilizer'
  | 'Pest Inspection'
  | 'Disease Follow-up'
  | 'Weed Management'
  | 'Harvest Preparation';

export interface FarmReminder {
  id: string;
  title: string;
  cropId?: string;
  cropName: string;
  category: ReminderCategory;
  date: string;
  time: string;
  repeatFrequency: 'Once' | 'Daily' | 'Weekly' | 'Bi-weekly';
  notes?: string;
  status: 'Pending' | 'Completed' | 'Snoozed';
  snoozedUntil?: string;
}

export interface CropTimelineUpdatePayload {
  targetStageId: GrowthStageId;
  targetStageName: string;
  lifecycleProgress: number;
  stageProgressPercent?: number;
  estimatedHarvestDate?: string;
  nextActivity?: string;
  reason?: string;
}

export interface AssistantSuggestedAction {
  id: string;
  type: 'activity' | 'timeline' | 'reminder';
  title: string;
  description?: string;
  category?: ReminderCategory | CropActivity['type'];
  date?: string;
  time?: string;
  repeatFrequency?: FarmReminder['repeatFrequency'];
  targetStageId?: GrowthStageId;
  stageProgressPercent?: number;
  estimatedHarvestDate?: string;
  nextActivity?: string;
  applied?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  imageUrl?: string;
  followUps?: string[];
  structured?: {
    summary?: string;
    actions?: string[];
    caution?: string;
  };
  suggestedActions?: AssistantSuggestedAction[];
  modelUsed?: string;
  tokenUsage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

export interface CropCatalogItem {
  key: string;
  name: string;
  nameHi: string;
  popularVarieties: string[];
  defaultSeason: Season;
  image: string;
  typicalDurationDays: number;
  cultivationMethod: string;
}

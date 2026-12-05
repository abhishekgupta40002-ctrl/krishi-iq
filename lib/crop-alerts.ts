import {
  deriveCropWeatherInsights,
  deriveWeatherAlertsFromForecast,
} from '@/lib/open-meteo';
import { daysBetween, formatReadableDate } from '@/lib/utils';
import type {
  AlertPriority,
  Crop,
  CropAlertsSummaryCounts,
  DiagnosisReport,
  WeatherAlert,
  WeatherData,
} from '@/types/krishi';

export const CROP_ALERTS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const PRIORITY_RANK: Record<AlertPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function isValidIsoDate(val?: string): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

function signedDaysDiff(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00Z`).getTime();
  const to = new Date(`${toIso}T00:00:00Z`).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / 86400000);
}

/**
 * Computes a deterministic signature of farm state + location + date
 * so 1-hour cached alerts automatically refresh if the farmer adds/edits
 * a crop or changes their village/district.
 */
export function buildCropAlertsSignature(params: {
  village?: string;
  block?: string;
  district?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  crops: Crop[];
  diagnoses: DiagnosisReport[];
  todayIso: string;
}): string {
  const cropSig = params.crops
    .filter((c) => !c.archived)
    .map((c) =>
      [
        c.id,
        c.cropKey,
        c.sowingDate,
        c.estimatedHarvestDate,
        c.currentStageId,
        c.healthStatus,
        c.conditions.lastIrrigationDate,
        c.conditions.lastFertilizerDate,
        c.location.district,
        c.location.village,
        typeof c.location.latitude === 'number' ? c.location.latitude.toFixed(3) : '',
        typeof c.location.longitude === 'number' ? c.location.longitude.toFixed(3) : '',
      ].join(':')
    )
    .sort()
    .join('|');

  const diagSig = params.diagnoses
    .slice(0, 6)
    .map((d) => `${d.id}:${d.followUpDate}:${d.severity}`)
    .sort()
    .join('|');

  return [
    params.village ?? '',
    params.block ?? '',
    params.district ?? '',
    params.state ?? '',
    params.latitude ?? '',
    params.longitude ?? '',
    params.todayIso,
    cropSig,
    diagSig,
  ]
    .join('#')
    .toLowerCase();
}

export function sortAlertsByPriority(alerts: WeatherAlert[]): WeatherAlert[] {
  return [...alerts].sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.createdAt.localeCompare(a.createdAt) || a.title.localeCompare(b.title);
  });
}

export function computeAlertCounts(alerts: WeatherAlert[]): CropAlertsSummaryCounts {
  let unread = 0;
  let high = 0;
  let medium = 0;
  let low = 0;
  for (const a of alerts) {
    if (!a.read) unread += 1;
    if (a.priority === 'high') high += 1;
    else if (a.priority === 'medium') medium += 1;
    else low += 1;
  }
  return {
    total: alerts.length,
    unread,
    high,
    medium,
    low,
  };
}

/**
 * Returns ONLY currently active alerts applicable to a specific crop
 * (crop-specific alerts + farm-wide Open-Meteo weather alerts), excluding other
 * crops' alerts and onboarding placeholders, sorted high -> medium -> low.
 */
export function filterCurrentCropAlerts(
  alerts: WeatherAlert[],
  crop: Pick<Crop, 'id' | 'name'>
): WeatherAlert[] {
  const cropNameLower = crop.name.trim().toLowerCase();
  const filtered = alerts.filter((a) => {
    if (a.id.startsWith('ca-onboard-')) return false;
    if (a.cropId) return a.cropId === crop.id;

    const affected = a.affectedCrop.toLowerCase();
    return (
      affected.includes(cropNameLower) ||
      affected.includes('all') ||
      affected.includes('your farm')
    );
  });

  return sortAlertsByPriority(filtered);
}

function buildCropTimelineAlerts(
  crop: Crop,
  weather: WeatherData | null,
  todayIso: string
): WeatherAlert[] {
  const out: WeatherAlert[] = [];
  const cropLabel = `${crop.name} (${crop.variety})`;
  const das = isValidIsoDate(crop.sowingDate) ? daysBetween(crop.sowingDate, todayIso) : 0;
  const insights = weather ? deriveCropWeatherInsights(crop, weather) : null;
  const maxHumidity = weather
    ? Math.max(...weather.forecast.map((d) => d.humidity), weather.humidity)
    : 65;
  const rainProb48h = weather
    ? Math.max(...weather.forecast.slice(0, 2).map((d) => d.rainProbability), weather.rainProbability)
    : 0;

  // 1. Crop-Specific Time-Based Lifecycle Windows (Days After Sowing)
  if (crop.cropKey === 'wheat') {
    if (das >= 18 && das <= 26) {
      out.push({
        id: `ca-stage-wheat-cri-${crop.id}-${todayIso}`,
        type: 'stage',
        priority: 'high',
        category: 'Crop Stage',
        dueBadge: `Day ${das} · CRI Window`,
        sourceTag: 'crop-timeline',
        title: `Wheat CRI Stage Critical Window (${crop.fieldName})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing · Crown Root Initiation (21 DAS peak)`,
        severity: 'Warning',
        explanation: `Your wheat is at Day ${das} since sowing. Crown Root Initiation (CRI) is the single highest-impact window for tiller count and final grain yield.`,
        suggestedAction:
          rainProb48h >= 50
            ? `Hold irrigation ahead of ${rainProb48h}% forecast rain, then broadcast 1st Urea split dose once topsoil is walkable.`
            : 'Ensure light 45–50 mm irrigation followed by 1st Urea split top-dressing if not yet applied.',
        read: false,
        createdAt: todayIso,
      });
    } else if (das >= 38 && das <= 48) {
      out.push({
        id: `ca-stage-wheat-tiller-${crop.id}-${todayIso}`,
        type: 'stage',
        priority: 'medium',
        category: 'Crop Stage',
        dueBadge: `Day ${das} · Tillering`,
        sourceTag: 'crop-timeline',
        title: `Wheat Late Tillering & Weed Check (${crop.fieldName})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing · Active Canopy Expansion`,
        severity: 'Watch',
        explanation: `At Day ${das}, wheat canopy closure begins. Phalaris minor (Mandusi) and broadleaf weeds compete sharply for nitrogen before jointing.`,
        suggestedAction:
          'Scout field bunds and inner rows for weeds and verify uniform green leaf color for nitrogen sufficiency.',
        read: false,
        createdAt: todayIso,
      });
    } else if (das >= 58 && das <= 74) {
      out.push({
        id: `ca-stage-wheat-boot-${crop.id}-${todayIso}`,
        type: 'pest',
        priority: maxHumidity >= 72 ? 'high' : 'medium',
        category: 'Crop Health',
        dueBadge: `Day ${das} · Booting/Heading`,
        sourceTag: 'crop-timeline',
        title: `Wheat Booting & Yellow Rust Watch (${crop.fieldName})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing · ${maxHumidity}% RH forecast`,
        severity: maxHumidity >= 72 ? 'Watch' : 'Advisory',
        explanation: `At Day ${das} (booting/heading), moisture stress cuts earhead length while humid mornings (${maxHumidity}% RH) increase Yellow Stripe Rust risk.`,
        suggestedAction:
          'Inspect upper flag leaves in morning light for yellow powdery stripes and avoid moisture stress.',
        read: false,
        createdAt: todayIso,
      });
    }
  } else if (crop.cropKey === 'mustard') {
    if (das >= 25 && das <= 36) {
      out.push({
        id: `ca-stage-mustard-branch-${crop.id}-${todayIso}`,
        type: 'stage',
        priority: 'medium',
        category: 'Crop Stage',
        dueBadge: `Day ${das} · Pre-Flowering`,
        sourceTag: 'crop-timeline',
        title: `Mustard Pre-Flowering Branching Window (${crop.fieldName})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing`,
        severity: 'Watch',
        explanation: `At Day ${das}, mustard enters branching and bud initiation—timely light moisture and Sulphur/Boron nutrition boost pod count.`,
        suggestedAction:
          'Verify light topsoil moisture and clear inter-row weeds before flowering begins.',
        read: false,
        createdAt: todayIso,
      });
    } else if (das >= 38 && das <= 68) {
      out.push({
        id: `ca-stage-mustard-aphid-${crop.id}-${todayIso}`,
        type: 'pest',
        priority: 'high',
        category: 'Crop Health',
        dueBadge: `Day ${das} · Flowering`,
        sourceTag: 'crop-timeline',
        title: `Mustard Flowering Aphid (Maho) & Pollinator Alert`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing · Flowering & Pod Initiation`,
        severity: 'Warning',
        explanation: `Flowering mustard (${das} DAS) is highly susceptible to Maho aphid clusters on tender apical shoots, while bees actively pollinate between 10 AM and 4 PM.`,
        suggestedAction:
          'Inspect 10 plants across field borders; install yellow sticky traps and apply neem/KVK-approved sprays ONLY in late evening to protect honeybees.',
        read: false,
        createdAt: todayIso,
      });
    }
  } else if (crop.cropKey === 'potato') {
    if (das >= 22 && das <= 34) {
      out.push({
        id: `ca-stage-potato-earth-${crop.id}-${todayIso}`,
        type: 'stage',
        priority: 'high',
        category: 'Crop Stage',
        dueBadge: `Day ${das} · Earthing-Up`,
        sourceTag: 'crop-timeline',
        title: `Potato Earthing-Up & Stolon Care Window`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing · ${crop.fieldName}`,
        severity: 'Warning',
        explanation: `At Day ${das}, stolons initiate tubers. Timely earthing-up keeps developing tubers covered, prevents greening, and improves furrow drainage.`,
        suggestedAction:
          'Raise soil ridges neatly around stems and complete split Nitrogen/Potash side-dressing before tubers swell.',
        read: false,
        createdAt: todayIso,
      });
    } else if (das >= 35 && das <= 72) {
      const blightRisk = maxHumidity >= 72 || rainProb48h >= 40;
      out.push({
        id: `ca-stage-potato-blight-${crop.id}-${todayIso}`,
        type: 'pest',
        priority: blightRisk ? 'high' : 'medium',
        category: 'Crop Health',
        dueBadge: `Day ${das} · Tuber Bulking`,
        sourceTag: 'crop-timeline',
        title: `Potato Tuber Bulking & Late Blight (Jhulsa) Watch`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing · Peak Humidity ${maxHumidity}%`,
        severity: blightRisk ? 'Warning' : 'Watch',
        explanation: `Tuber bulking (${das} DAS) combined with ${maxHumidity}% humidity creates prime conditions for Late Blight (Jhulsa) spread on lower foliage.`,
        suggestedAction:
          'Keep furrow water below ridge tops, inspect lower leaves every 48 hours, and scan any water-soaked spots in Diagnosis.',
        read: false,
        createdAt: todayIso,
      });
    }
  } else if (crop.cropKey === 'rice') {
    if (das >= 18 && das <= 32) {
      out.push({
        id: `ca-stage-rice-tiller-${crop.id}-${todayIso}`,
        type: 'stage',
        priority: 'high',
        category: 'Crop Stage',
        dueBadge: `Day ${das} · Tillering`,
        sourceTag: 'crop-timeline',
        title: `Paddy Active Tillering Water & Urea Window`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing/Transplanting`,
        severity: 'Watch',
        explanation: `At Day ${das}, paddy tillering determines panicle density. Maintain shallow 2–5 cm water depth rather than deep stagnation.`,
        suggestedAction:
          'Complete tillering Urea top-dressing and scout stems for leaf folder or stem borer.',
        read: false,
        createdAt: todayIso,
      });
    } else if (das >= 50 && das <= 70) {
      out.push({
        id: `ca-stage-rice-panicle-${crop.id}-${todayIso}`,
        type: 'stage',
        priority: 'high',
        category: 'Crop Stage',
        dueBadge: `Day ${das} · Panicle`,
        sourceTag: 'crop-timeline',
        title: `Paddy Panicle Initiation Critical Moisture Window`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `${das} Days After Sowing`,
        severity: 'Warning',
        explanation: `Panicle initiation (${das} DAS) cannot tolerate water stress. Keep root zone consistently saturated.`,
        suggestedAction:
          'Maintain standing water and check lower sheaths for sheath blight or brown planthopper.',
        read: false,
        createdAt: todayIso,
      });
    }
  } else if (das >= 0 && das <= 14) {
    out.push({
      id: `ca-stage-early-${crop.id}-${todayIso}`,
      type: 'stage',
      priority: 'medium',
      category: 'Crop Stage',
      dueBadge: `Day ${das} · Emergence`,
      sourceTag: 'crop-timeline',
      title: `${crop.name} Seedling Emergence & Stand Check`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime: `${das} Days After Sowing · ${crop.fieldName}`,
      severity: 'Watch',
      explanation: `Early germination phase (Day ${das}): uneven emergence or surface crusting can reduce plant stand permanently.`,
      suggestedAction:
        'Check row germination uniformity, fill gaps early if needed, and prevent surface water stagnation.',
      read: false,
      createdAt: todayIso,
    });
  }

  // 2. Upcoming Stage Transition Reminder from crop.stages
  const upcomingStage = crop.stages.find((st) => {
    if (st.status !== 'upcoming' || !isValidIsoDate(st.estimatedDate)) return false;
    const diff = signedDaysDiff(todayIso, st.estimatedDate);
    return diff >= -2 && diff <= 7;
  });

  if (upcomingStage) {
    const diff = signedDaysDiff(todayIso, upcomingStage.estimatedDate);
    const dueLabel =
      diff <= 0 ? 'Starting now' : diff === 1 ? 'Tomorrow' : `In ${diff} days`;
    out.push({
      id: `ca-transition-${crop.id}-${upcomingStage.id}-${todayIso}`,
      type: 'stage',
      priority: diff <= 2 ? 'high' : 'medium',
      category: 'Crop Stage',
      dueBadge: dueLabel,
      sourceTag: 'crop-timeline',
      title: `Upcoming Stage: ${upcomingStage.name} (${crop.name})`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime: `Est. ${formatReadableDate(upcomingStage.estimatedDate)} (${dueLabel})`,
      severity: diff <= 2 ? 'Watch' : 'Advisory',
      explanation: upcomingStage.description,
      suggestedAction: upcomingStage.tip,
      read: false,
      createdAt: todayIso,
    });
  }

  // 3. Harvest Countdown Alert (Time to estimatedHarvestDate)
  if (isValidIsoDate(crop.estimatedHarvestDate)) {
    const daysToHarvest = signedDaysDiff(todayIso, crop.estimatedHarvestDate);
    if (daysToHarvest >= -5 && daysToHarvest <= 7) {
      out.push({
        id: `ca-harvest-now-${crop.id}-${todayIso}`,
        type: 'harvest',
        priority: 'high',
        category: 'Harvest',
        dueBadge: daysToHarvest <= 0 ? 'Harvest Due' : `${daysToHarvest}d left`,
        sourceTag: 'crop-timeline',
        title: `${crop.name} Harvest Window Active (${crop.fieldName})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `Target ${formatReadableDate(crop.estimatedHarvestDate)}`,
        severity: 'Warning',
        explanation: `${crop.name} is within ${Math.max(0, daysToHarvest)} days of its estimated harvest date (${formatReadableDate(crop.estimatedHarvestDate)}).`,
        suggestedAction:
          'Verify grain/produce maturity indicators, harvest in dry morning hours, and keep tarpaulins & dry storage ready.',
        read: false,
        createdAt: todayIso,
      });
    } else if (daysToHarvest >= 8 && daysToHarvest <= 16) {
      out.push({
        id: `ca-harvest-prep-${crop.id}-${todayIso}`,
        type: 'harvest',
        priority: 'medium',
        category: 'Harvest',
        dueBadge: `${daysToHarvest}d to harvest`,
        sourceTag: 'crop-timeline',
        title: `Stop Pre-Harvest Irrigation Soon (${crop.name})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `Est. Harvest ${formatReadableDate(crop.estimatedHarvestDate)}`,
        severity: 'Watch',
        explanation: `${daysToHarvest} days remain until estimated harvest. Irrigating too close to maturity delays drying and increases shattering/rotting.`,
        suggestedAction:
          crop.cropKey === 'potato'
            ? 'Plan dehaulming (vine cutting) 10 days prior to digging for firm tuber skin curing.'
            : 'Stop irrigation 10–14 days before harvest and inspect crop checklist items.',
        read: false,
        createdAt: todayIso,
      });
    } else if (daysToHarvest >= 17 && daysToHarvest <= 30) {
      out.push({
        id: `ca-harvest-plan-${crop.id}-${todayIso}`,
        type: 'harvest',
        priority: 'low',
        category: 'Harvest',
        dueBadge: `${daysToHarvest}d to harvest`,
        sourceTag: 'crop-timeline',
        title: `Harvest Preparation Ahead (${crop.name})`,
        affectedCrop: cropLabel,
        cropId: crop.id,
        expectedDateTime: `Est. Harvest ${formatReadableDate(crop.estimatedHarvestDate)}`,
        severity: 'Advisory',
        explanation: `${crop.name} enters late maturity over the next ${daysToHarvest} days.`,
        suggestedAction:
          'Review harvest checklist, clean storage bags/tarpaulins, and check market or cold-storage availability.',
        read: false,
        createdAt: todayIso,
      });
    }
  }

  // 4. Time-Based Irrigation & Open-Meteo Soil Moisture Alert
  const daysSinceIrrigation = isValidIsoDate(crop.conditions.lastIrrigationDate)
    ? daysBetween(crop.conditions.lastIrrigationDate, todayIso)
    : null;
  const soilPct = insights?.soilMoisturePercent ?? crop.management.irrigation.soilMoisturePercent;
  const soilStatus = insights?.soilMoistureStatus ?? crop.management.irrigation.soilMoistureStatus;

  if (soilStatus === 'Excess' || (soilPct >= 82 && rainProb48h >= 50)) {
    out.push({
      id: `ca-irrig-excess-${crop.id}-${todayIso}`,
      type: 'waterlogging',
      priority: 'high',
      category: 'Irrigation',
      dueBadge: `Soil ${soilPct}%`,
      sourceTag: 'soil-moisture',
      title: `Excess Moisture / Drainage Alert (${crop.fieldName})`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime: `Topsoil ${soilPct}% · ${rainProb48h}% rain ahead`,
      severity: 'Warning',
      explanation: `Open-Meteo shows topsoil saturation at ${soilPct}%${insights ? ` (${insights.soilMoistureRaw.toFixed(3)} m³/m³)` : ''} with ${rainProb48h}% rainfall probability over 48h.`,
      suggestedAction:
        'Hold all irrigation and open field bund outlets to prevent root oxygen stress.',
      read: false,
      createdAt: todayIso,
    });
  } else if (
    soilStatus === 'Low' ||
    (daysSinceIrrigation !== null && daysSinceIrrigation >= 14 && rainProb48h < 45)
  ) {
    const urgent =
      soilPct < 42 || (daysSinceIrrigation !== null && daysSinceIrrigation >= 21);
    out.push({
      id: `ca-irrig-due-${crop.id}-${todayIso}`,
      type: 'irrigation',
      priority: urgent ? 'high' : 'medium',
      category: 'Irrigation',
      dueBadge:
        daysSinceIrrigation !== null ? `${daysSinceIrrigation}d since water` : `Soil ${soilPct}%`,
      sourceTag: 'soil-moisture',
      title: `Irrigation Due for ${crop.name} (${crop.fieldName})`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime:
        daysSinceIrrigation !== null
          ? `Last irrigated ${daysSinceIrrigation} days ago · Topsoil ${soilPct}%`
          : `Topsoil moisture at ${soilPct}%`,
      severity: urgent ? 'Warning' : 'Watch',
      explanation: `${insights?.irrigationAdvice ?? `Topsoil moisture (${soilPct}%) is dropping`} with ${rainProb48h}% rain chance over the next 48 hours.`,
      suggestedAction: `Apply ${crop.management.irrigation.waterRequirement} during cool morning or evening hours via ${crop.conditions.irrigationSource}.`,
      read: false,
      createdAt: todayIso,
    });
  } else if (daysSinceIrrigation !== null && daysSinceIrrigation >= 9) {
    out.push({
      id: `ca-irrig-check-${crop.id}-${todayIso}`,
      type: 'irrigation',
      priority: 'low',
      category: 'Irrigation',
      dueBadge: `${daysSinceIrrigation}d since water`,
      sourceTag: 'soil-moisture',
      title: `Check 5 cm Soil Moisture (${crop.name})`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime: `Last irrigated ${formatReadableDate(crop.conditions.lastIrrigationDate)}`,
      severity: 'Advisory',
      explanation: `It has been ${daysSinceIrrigation} days since your last logged irrigation; live Open-Meteo topsoil estimate is ${soilPct}% (${soilStatus}).`,
      suggestedAction: insights?.irrigationAdvice ?? 'Check root-zone moisture manually before next irrigation cycle.',
      read: false,
      createdAt: todayIso,
    });
  }

  // 5. Time-Based Fertilizer Follow-Up Reminder
  const daysSinceFert = isValidIsoDate(crop.conditions.lastFertilizerDate)
    ? daysBetween(crop.conditions.lastFertilizerDate, todayIso)
    : null;
  if (
    daysSinceFert !== null &&
    daysSinceFert >= 20 &&
    ['germination', 'vegetative', 'flowering'].includes(crop.currentStageId)
  ) {
    out.push({
      id: `ca-fert-due-${crop.id}-${todayIso}`,
      type: 'fertilizer',
      priority: rainProb48h >= 50 ? 'medium' : daysSinceFert >= 30 ? 'high' : 'medium',
      category: 'Nutrition',
      dueBadge: `${daysSinceFert}d since NPK`,
      sourceTag: 'nutrition',
      title: `Split Nutrition Window (${crop.name})`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime: `Last fertilizer ${daysSinceFert} days ago (${formatReadableDate(crop.conditions.lastFertilizerDate)})`,
      severity: rainProb48h >= 50 ? 'Watch' : 'Advisory',
      explanation: `Planned next dose: ${crop.management.fertilizer.upcomingApplication}. ${
        rainProb48h >= 50
          ? `Rain (${rainProb48h}%) expected within 48h could wash away surface Urea.`
          : `Current stage (${crop.currentStageName}) responds well to timely split nutrition.`
      }`,
      suggestedAction:
        rainProb48h >= 50
          ? 'Delay Urea broadcast until forecast rain passes and soil is walkable.'
          : `Follow ${crop.management.fertilizer.npkRecommendation} in dry leaf hours.`,
      read: false,
      createdAt: todayIso,
    });
  }

  // 6. Crop Health Status Alert
  if (crop.healthStatus === 'risk' || crop.healthStatus === 'attention') {
    out.push({
      id: `ca-health-${crop.id}-${todayIso}`,
      type: 'pest',
      priority: crop.healthStatus === 'risk' ? 'high' : 'medium',
      category: 'Crop Health',
      dueBadge: crop.healthStatus === 'risk' ? 'High Watch' : 'Attention',
      sourceTag: 'crop-timeline',
      title: `${crop.healthStatus === 'risk' ? 'Urgent Crop Health Watch' : 'Field Symptom Follow-up'}: ${crop.name}`,
      affectedCrop: cropLabel,
      cropId: crop.id,
      expectedDateTime: `${crop.fieldName} · ${crop.currentStageName}`,
      severity: crop.healthStatus === 'risk' ? 'Warning' : 'Watch',
      explanation: crop.management.pestDisease.statusText,
      suggestedAction: `${crop.management.pestDisease.preventiveTip} Capture a fresh leaf photo in Diagnosis if symptoms expand.`,
      read: false,
      createdAt: todayIso,
    });
  }

  return out;
}

function buildDiagnosisFollowUpAlerts(
  diagnoses: DiagnosisReport[],
  todayIso: string
): WeatherAlert[] {
  const out: WeatherAlert[] = [];

  for (const d of diagnoses.slice(0, 8)) {
    if (d.id.startsWith('diag-demo-') || d.isHealthy) continue;
    if (!isValidIsoDate(d.followUpDate)) continue;
    const daysUntil = signedDaysDiff(todayIso, d.followUpDate);
    if (daysUntil <= 3 && daysUntil >= -14) {
      out.push({
        id: `ca-diag-${d.id}-${todayIso}`,
        type: 'diagnosis',
        priority: daysUntil <= 0 || d.severity === 'High' ? 'high' : 'medium',
        category: 'Crop Health',
        dueBadge:
          daysUntil < 0
            ? `${Math.abs(daysUntil)}d overdue`
            : daysUntil === 0
              ? 'Due Today'
              : `In ${daysUntil}d`,
        sourceTag: 'diagnosis',
        title: `Diagnosis Follow-up: ${d.suspectedDisease}`,
        affectedCrop: d.cropName,
        cropId: d.cropId,
        expectedDateTime: `Follow-up scheduled ${formatReadableDate(d.followUpDate)}`,
        severity: daysUntil <= 0 ? 'Warning' : 'Watch',
        explanation: `Previously scanned on ${formatReadableDate(d.createdAt)} (${d.severity} severity, ${d.confidencePercent}% confidence). Re-checking confirms whether spread has stopped.`,
        suggestedAction:
          d.immediateActions[0] ?? 'Re-scan affected leaves in Diagnosis to track recovery.',
        read: false,
        createdAt: todayIso,
      });
    }
  }

  return out;
}

/**
 * Generates comprehensive, non-database-based Crop & Weather Alerts from:
 * - Live Open-Meteo weather, soil moisture, and ET0 telemetry
 * - Time-based crop lifecycle milestones (DAS), upcoming stages, and harvest countdowns
 * - Time-elapsed irrigation & fertilizer intervals
 * - Pending Gemini diagnosis follow-up windows
 * Returned alerts are sorted strictly by Priority: high -> medium -> low.
 */
export function generateCropAndWeatherAlerts(params: {
  weather: WeatherData | null;
  crops: Crop[];
  diagnoses?: DiagnosisReport[];
  todayIso: string;
}): WeatherAlert[] {
  const activeCrops = params.crops.filter((c) => !c.archived);
  const generated: WeatherAlert[] = [];

  if (params.weather) {
    generated.push(...deriveWeatherAlertsFromForecast(params.weather, activeCrops));
  }

  for (const crop of activeCrops) {
    generated.push(...buildCropTimelineAlerts(crop, params.weather, params.todayIso));
  }

  if (params.diagnoses?.length) {
    generated.push(...buildDiagnosisFollowUpAlerts(params.diagnoses, params.todayIso));
  }

  if (activeCrops.length === 0) {
    generated.push({
      id: `ca-onboard-${params.todayIso}`,
      type: 'stage',
      priority: 'low',
      category: 'Crop Stage',
      dueBadge: 'Setup',
      sourceTag: 'crop-timeline',
      title: 'Register a Crop to Unlock Timeline & Stage Alerts',
      affectedCrop: 'Your Farm',
      expectedDateTime: `Updated ${formatReadableDate(params.todayIso)}`,
      severity: 'Advisory',
      explanation:
        'Live Open-Meteo weather alerts are active. Adding your crops with sowing dates unlocks automatic CRI/flowering reminders, irrigation timing, and harvest countdown alerts.',
      suggestedAction: 'Open My Crops → Add Crop to register your field.',
      read: false,
      createdAt: params.todayIso,
    });
  }

  // Deduplicate by ID and sort strictly by priority (high -> medium -> low)
  const seen = new Set<string>();
  const deduped = generated.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return sortAlertsByPriority(deduped);
}

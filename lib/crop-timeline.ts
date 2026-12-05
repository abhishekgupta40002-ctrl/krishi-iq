import type { Crop, CropActivity, CropStageProgress, GrowthStageId } from '@/types/krishi';

export interface CropStageDefinition {
  id: GrowthStageId;
  name: string;
  nameHi: string;
  offsetDays: number;
  lifecyclePct: number;
  description: string;
  tip: string;
  defaultNextActivity: string;
  defaultNextActivityHi: string;
}

export const CROP_STAGE_DEFINITIONS: CropStageDefinition[] = [
  {
    id: 'land_preparation',
    name: 'Land Preparation',
    nameHi: 'भूमि तैयारी',
    offsetDays: -7,
    lifecyclePct: 8,
    description: 'Field leveling, deep ploughing, and basal organic manure incorporation.',
    tip: 'Ensure fine tilth and clean bunds to conserve residual soil moisture.',
    defaultNextActivity: 'Complete field leveling & basal compost incorporation',
    defaultNextActivityHi: 'खेत की समतलीकरण और आधार खाद मिलाना पूरा करें',
  },
  {
    id: 'sowing',
    name: 'Sowing',
    nameHi: 'बुवाई',
    offsetDays: 0,
    lifecyclePct: 16,
    description: 'Seed treatment and uniform line sowing for healthy emergence.',
    tip: 'Maintain proper row spacing for sunlight and airflow.',
    defaultNextActivity: 'Check seed depth & uniform moisture across ridges',
    defaultNextActivityHi: 'बीज की गहराई और नमी की जांच करें',
  },
  {
    id: 'germination',
    name: 'Germination',
    nameHi: 'अंकुरण',
    offsetDays: 10,
    lifecyclePct: 26,
    description: 'Seedling emergence and root establishment in topsoil.',
    tip: 'Protect young shoots from crusting and excess standing water.',
    defaultNextActivity: 'Inspect seedling stand & prepare first light irrigation',
    defaultNextActivityHi: 'पौधों के जमाव की जांच करें और हल्की सिंचाई की तैयारी करें',
  },
  {
    id: 'vegetative',
    name: 'Vegetative Growth',
    nameHi: 'वानस्पतिक वृद्धि',
    offsetDays: 28,
    lifecyclePct: 42,
    description: 'Active tillering, leaf canopy expansion, and CRI root development.',
    tip: 'Critical window for timely nitrogen top-dressing and moisture balance.',
    defaultNextActivity: 'Monitor tillering, weed control & split nitrogen timing',
    defaultNextActivityHi: 'कल्ले फूटने, निराई और यूरिया छिड़काव का ध्यान रखें',
  },
  {
    id: 'flowering',
    name: 'Flowering',
    nameHi: 'फूल अवस्था',
    offsetDays: 60,
    lifecyclePct: 60,
    description: 'Heading, bud initiation, and pollination phase.',
    tip: 'Avoid moisture stress and monitor closely for aphids or rust.',
    defaultNextActivity: 'Prevent moisture stress & inspect blooms for aphids/rust',
    defaultNextActivityHi: 'फूल अवस्था में नमी बनाए रखें और माहू/रतुआ की जांच करें',
  },
  {
    id: 'development',
    name: 'Crop Development',
    nameHi: 'दाना/फल विकास',
    offsetDays: 82,
    lifecyclePct: 76,
    description: 'Grain/pod/tuber bulking and nutrient translocation.',
    tip: 'Maintain steady moisture and check lower foliage for fungal spots.',
    defaultNextActivity: 'Maintain steady root moisture for grain/pod filling',
    defaultNextActivityHi: 'दाना भरने के लिए हल्की और संतुलित नमी बनाए रखें',
  },
  {
    id: 'maturity',
    name: 'Maturity',
    nameHi: 'पकने की अवस्था',
    offsetDays: 108,
    lifecyclePct: 90,
    description: 'Natural drying, color change, and dry matter consolidation.',
    tip: 'Stop irrigation 10–15 days prior to harvest for clean grain quality.',
    defaultNextActivity: 'Stop heavy irrigation & monitor physiological maturity',
    defaultNextActivityHi: 'अंतिम सिंचाई रोकें और फसल पकने के संकेत जांचें',
  },
  {
    id: 'harvest',
    name: 'Harvest Ready',
    nameHi: 'कटाई',
    offsetDays: 125,
    lifecyclePct: 98,
    description: 'Optimal harvest window, threshing, and safe moisture storage.',
    tip: 'Harvest in dry morning hours and dry produce thoroughly before bagging.',
    defaultNextActivity: 'Plan dry-weather harvesting, threshing & safe grain drying',
    defaultNextActivityHi: 'साफ मौसम में कटाई, गहाई और सुरक्षित भंडारण की तैयारी करें',
  },
];

export const STAGE_PROGRESS_MAP: Record<GrowthStageId, { name: string; nameHi: string; pct: number }> =
  CROP_STAGE_DEFINITIONS.reduce(
    (acc, def) => {
      acc[def.id] = { name: def.name, nameHi: def.nameHi, pct: def.lifecyclePct };
      return acc;
    },
    {} as Record<GrowthStageId, { name: string; nameHi: string; pct: number }>
  );

export function buildStagesForStageId(
  currentStageId: GrowthStageId,
  sowingDate: string,
  harvestDate: string,
  cropName: string,
  options?: {
    currentStageProgressPercent?: number;
    existingStages?: CropStageProgress[];
  }
): CropStageProgress[] {
  const base = new Date(`${sowingDate}T00:00:00`);
  const safeBase = Number.isNaN(base.getTime()) ? new Date('2026-11-10T00:00:00') : base;
  const activeIdx = Math.max(
    0,
    CROP_STAGE_DEFINITIONS.findIndex((s) => s.id === currentStageId)
  );
  const clampedStagePct = Math.max(
    5,
    Math.min(100, Math.round(options?.currentStageProgressPercent ?? 62))
  );

  return CROP_STAGE_DEFINITIONS.map((def, index) => {
    const dt = new Date(safeBase.getTime() + def.offsetDays * 86400000);
    const existingMatch = options?.existingStages?.find((s) => s.id === def.id);
    const estDate =
      def.id === 'harvest' && harvestDate
        ? harvestDate
        : existingMatch?.estimatedDate || dt.toISOString().slice(0, 10);

    const status =
      index < activeIdx ? 'completed' : index === activeIdx ? 'current' : 'upcoming';

    return {
      id: def.id,
      name: def.id === 'harvest' ? 'Harvest' : def.name,
      nameHi: def.nameHi,
      status,
      estimatedDate: estDate,
      progressPercent:
        status === 'completed' ? 100 : status === 'current' ? clampedStagePct : 0,
      description:
        def.id === 'sowing'
          ? `Seed treatment and uniform line sowing for ${cropName}.`
          : def.description,
      tip: def.tip,
    };
  });
}

export interface CropTimelineUpdateInput {
  targetStageId: GrowthStageId;
  stageProgressPercent?: number;
  estimatedHarvestDate?: string;
  nextActivity?: string;
  nextActivityHi?: string;
  reason?: string;
  todayIso?: string;
  source?: 'ai' | 'manual';
}

export function applyCropTimelineUpdate(
  crop: Crop,
  input: CropTimelineUpdateInput
): Partial<Crop> {
  const def =
    CROP_STAGE_DEFINITIONS.find((s) => s.id === input.targetStageId) ??
    CROP_STAGE_DEFINITIONS.find((s) => s.id === crop.currentStageId) ??
    CROP_STAGE_DEFINITIONS[3];

  const validHarvestDate =
    input.estimatedHarvestDate && /^\d{4}-\d{2}-\d{2}$/.test(input.estimatedHarvestDate)
      ? input.estimatedHarvestDate
      : crop.estimatedHarvestDate;

  const idx = CROP_STAGE_DEFINITIONS.findIndex((s) => s.id === def.id);
  const prevPct = idx > 0 ? CROP_STAGE_DEFINITIONS[idx - 1].lifecyclePct : 0;
  const stagePct =
    typeof input.stageProgressPercent === 'number'
      ? Math.max(5, Math.min(100, Math.round(input.stageProgressPercent)))
      : 62;

  const lifecycleProgress =
    typeof input.stageProgressPercent === 'number'
      ? Math.max(
          2,
          Math.min(100, Math.round(prevPct + ((def.lifecyclePct - prevPct) * stagePct) / 100))
        )
      : def.lifecyclePct;

  const stages = buildStagesForStageId(
    def.id,
    crop.sowingDate,
    validHarvestDate,
    crop.name,
    {
      currentStageProgressPercent: stagePct,
      existingStages: crop.stages,
    }
  );

  const nextActivity = input.nextActivity?.trim() || def.defaultNextActivity;
  const nextActivityHi = input.nextActivityHi?.trim() || def.defaultNextActivityHi;
  const dateIso =
    input.todayIso && /^\d{4}-\d{2}-\d{2}$/.test(input.todayIso)
      ? input.todayIso
      : new Date().toISOString().slice(0, 10);

  const newActivity: CropActivity = {
    id: `act-timeline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    cropId: crop.id,
    type: 'observation',
    title: `Growth Timeline → ${def.name}`,
    description:
      input.reason?.trim() ||
      `Updated crop growth stage to ${def.name} (${lifecycleProgress}% lifecycle${
        validHarvestDate !== crop.estimatedHarvestDate
          ? `, Est. harvest ${validHarvestDate}`
          : ''
      })${input.source === 'ai' ? ' via AI Assistant' : ''}.`,
    date: dateIso,
    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };

  return {
    currentStageId: def.id,
    currentStageName: def.name,
    lifecycleProgress,
    estimatedHarvestDate: validHarvestDate,
    nextActivity,
    nextActivityHi,
    stages,
    activities: [newActivity, ...(crop.activities ?? [])].slice(0, 25),
    updatedAt: new Date().toISOString(),
  };
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Droplets,
  Leaf,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { FieldLocationPinPicker, type FieldPinCoordinates } from '@/components/field-location-pin';
import { SafeImage } from '@/components/safe-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useKrishi } from '@/context/krishi-context';
import {
  BIHAR_DISTRICTS,
  DRAINAGE_CONDITIONS,
  FERTILIZER_OPTIONS,
  FLOOD_SUSCEPTIBILITY_OPTIONS,
  formatLandSize,
  IRRIGATION_METHODS,
  IRRIGATION_SOURCES,
  LAND_UNITS,
  SOIL_TYPES,
  SYMPTOM_PRESETS,
  WATER_AVAILABILITY_OPTIONS,
} from '@/data/bihar-locations';
import { CROP_CATALOG } from '@/data/mock-data';
import { cn, formatReadableDate } from '@/lib/utils';
import type { GrowthStageId, LandUnit, Season, WeatherData } from '@/types/krishi';

const GROWTH_STAGE_OPTIONS: { id: GrowthStageId; label: string }[] = [
  { id: 'land_preparation', label: 'Land Preparation' },
  { id: 'sowing', label: 'Sowing' },
  { id: 'germination', label: 'Germination' },
  { id: 'vegetative', label: 'Vegetative Growth' },
  { id: 'flowering', label: 'Flowering' },
  { id: 'development', label: 'Crop Development' },
  { id: 'maturity', label: 'Maturity' },
  { id: 'harvest', label: 'Harvest' },
];

const ANALYSIS_STEPS = [
  'Analyzing your crop',
  'Understanding your land',
  'Evaluating growing conditions',
  'Preparing your personalized farming plan',
];

export default function AddCropPage() {
  const router = useRouter();
  const { copy, profile, addCrop, showToast } = useKrishi();

  const [step, setStep] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Crop details
  const [cropSearch, setCropSearch] = useState('');
  const [isCustomCrop, setIsCustomCrop] = useState(false);
  const [selectedCropKey, setSelectedCropKey] = useState('wheat');
  const [cropName, setCropName] = useState('Wheat');
  const [cropNameHi, setCropNameHi] = useState('गेहूं (Wheat)');
  const [variety, setVariety] = useState('HD-2967');
  const [season, setSeason] = useState<Season>('Rabi');
  const [sowingDate, setSowingDate] = useState('2026-11-15');
  const [currentStageId, setCurrentStageId] = useState<GrowthStageId>('vegetative');
  const [cultivationMethod, setCultivationMethod] = useState('Zero-Tillage / Line Sowing');
  const [expectedHarvestDate, setExpectedHarvestDate] = useState('');
  const [previousCrop, setPreviousCrop] = useState('Rice (Paddy)');

  // Step 2: Land & location
  const [fieldName, setFieldName] = useState('');
  const [landSize, setLandSize] = useState('1.5');
  const [landUnit, setLandUnit] = useState<LandUnit>(profile.preferredUnit);
  const [stateName, setStateName] = useState('Bihar');
  const [district, setDistrict] = useState(profile.district || 'Patna');
  const [block, setBlock] = useState(profile.block || 'Bihta');
  const [village, setVillage] = useState(profile.village || 'Bihta');
  const [soilType, setSoilType] = useState(SOIL_TYPES[0]);
  const [soilPh, setSoilPh] = useState("I don't know");
  const [drainage, setDrainage] = useState(DRAINAGE_CONDITIONS[1]);
  const [floodSusceptibility, setFloodSusceptibility] = useState(FLOOD_SUSCEPTIBILITY_OPTIONS[0]);

  // Step 3: Farming conditions
  const [irrigationSource, setIrrigationSource] = useState(IRRIGATION_SOURCES[0]);
  const [irrigationMethod, setIrrigationMethod] = useState(IRRIGATION_METHODS[0]);
  const [waterAvailability, setWaterAvailability] = useState(WATER_AVAILABILITY_OPTIONS[1]);
  const [lastIrrigationDate, setLastIrrigationDate] = useState('');
  const [dontKnowIrrigationDate, setDontKnowIrrigationDate] = useState(false);
  const [fertilizersApplied, setFertilizersApplied] = useState<string[]>(['DAP (Phosphorus)']);
  const [lastFertilizerDate, setLastFertilizerDate] = useState('');
  const [dontKnowFertilizerDate, setDontKnowFertilizerDate] = useState(false);
  const [previousPesticide, setPreviousPesticide] = useState('None');
  const [existingSymptoms, setExistingSymptoms] = useState(SYMPTOM_PRESETS[0]);
  const [cropCondition, setCropCondition] = useState('Good');
  const [budget, setBudget] = useState('');
  const [farmingPreference, setFarmingPreference] = useState<'Organic' | 'Conventional' | 'Mixed'>(
    'Conventional'
  );

  // Step 4: Animated AI plan generation
  const [generating, setGenerating] = useState(false);
  const [analysisPhase, setAnalysisPhase] = useState(0);

  // Live Open-Meteo location preview in Step 2
  const [pinnedLocation, setPinnedLocation] = useState<FieldPinCoordinates | null>(null);
  const [previewWeather, setPreviewWeather] = useState<WeatherData | null>(null);
  const [previewWeatherLoading, setPreviewWeatherLoading] = useState(false);

  useEffect(() => {
    if (step !== 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPreviewWeatherLoading(true);
      const sp = new URLSearchParams({
        village: village.trim(),
        block: block.trim(),
        district: district.trim(),
        state: stateName.trim() || 'Bihar',
      });
      if (pinnedLocation) {
        sp.set('lat', String(pinnedLocation.latitude));
        sp.set('lon', String(pinnedLocation.longitude));
        if (pinnedLocation.pinnedLabel) {
          sp.set('label', pinnedLocation.pinnedLabel);
        }
      }
      void fetch(`/api/weather?${sp.toString()}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { weather?: WeatherData } | null) => {
          if (!controller.signal.aborted && data?.weather) {
            setPreviewWeather(data.weather);
          }
        })
        .catch(() => {
          // Ignore preview fetch errors
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setPreviewWeatherLoading(false);
          }
        });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [block, district, pinnedLocation, stateName, step, village]);

  const filteredCatalog = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    if (!q) return CROP_CATALOG;
    return CROP_CATALOG.filter(
      (c) => c.name.toLowerCase().includes(q) || c.nameHi.toLowerCase().includes(q)
    );
  }, [cropSearch]);

  const activeCatalogItem = useMemo(
    () => CROP_CATALOG.find((c) => c.key === selectedCropKey),
    [selectedCropKey]
  );

  const districtInfo = useMemo(
    () => BIHAR_DISTRICTS.find((d) => d.name === district) ?? BIHAR_DISTRICTS[0],
    [district]
  );

  const selectCatalogCrop = (key: string) => {
    const item = CROP_CATALOG.find((c) => c.key === key);
    if (!item) return;
    setIsCustomCrop(false);
    setSelectedCropKey(item.key);
    setCropName(item.name);
    setCropNameHi(item.nameHi);
    setVariety(item.popularVarieties[0] ?? '');
    setSeason(item.defaultSeason);
    setCultivationMethod(item.cultivationMethod);
  };

  const toggleFertilizer = (item: string) => {
    if (item === 'None applied yet' || item === "I don't know") {
      setFertilizersApplied([item]);
      return;
    }
    setFertilizersApplied((prev) => {
      const cleaned = prev.filter((x) => x !== 'None applied yet' && x !== "I don't know");
      return cleaned.includes(item) ? cleaned.filter((x) => x !== item) : [...cleaned, item];
    });
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!cropName.trim()) {
        setError('Please select or enter a crop name.');
        return;
      }
      if (!sowingDate) {
        setError('Please select the sowing date.');
        return;
      }
    }
    if (step === 2) {
      if (!fieldName.trim()) {
        setError('Please give your field a recognizable name (e.g. Purab Plot).');
        return;
      }
      const parsed = Number.parseFloat(landSize);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setError('Please enter a valid land size greater than 0.');
        return;
      }
      if (!village.trim()) {
        setError('Please enter your village name.');
        return;
      }
    }
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGeneratePlan = () => {
    setGenerating(true);
    setAnalysisPhase(0);

    const timers = [
      window.setTimeout(() => setAnalysisPhase(1), 750),
      window.setTimeout(() => setAnalysisPhase(2), 1500),
      window.setTimeout(() => setAnalysisPhase(3), 2250),
      window.setTimeout(() => {
        void (async () => {
          const created = await addCrop({
            cropKey: isCustomCrop ? 'custom' : selectedCropKey,
            name: cropName.trim(),
            nameHi: cropNameHi.trim() || cropName.trim(),
            variety: variety.trim() || 'Improved Local',
            season,
            sowingDate,
            currentStageId,
            cultivationMethod,
            expectedHarvestDate: expectedHarvestDate || undefined,
            previousCrop: previousCrop || undefined,
            image: activeCatalogItem?.image || '/images/crop-wheat.jpg',
            fieldName: fieldName.trim(),
            landSize: Number.parseFloat(landSize) || 1,
            landUnit,
            state: stateName || 'Bihar',
            district,
            block: block.trim() || districtInfo.blocks[0],
            village: village.trim(),
            ...(pinnedLocation
              ? {
                  latitude: pinnedLocation.latitude,
                  longitude: pinnedLocation.longitude,
                  pinnedLabel: pinnedLocation.pinnedLabel,
                }
              : {}),
            soilType,
            soilPh,
            drainage,
            floodSusceptibility,
            irrigationSource,
            irrigationMethod,
            waterAvailability,
            lastIrrigationDate: dontKnowIrrigationDate
              ? "I don't know"
              : lastIrrigationDate || 'Not recorded',
            fertilizersApplied,
            lastFertilizerDate: dontKnowFertilizerDate
              ? "I don't know"
              : lastFertilizerDate || 'Not recorded',
            previousPesticide,
            existingSymptoms,
            cropCondition,
            budget: budget.trim() || undefined,
            farmingPreference,
          });

          showToast('Crop Plan Ready!', `${created.name} saved to database.`);
          router.push(`/my-crops/${created.id}`);
        })();
      }, 3050),
    ];

    return () => timers.forEach(clearTimeout);
  };

  return (
    <AppShell
      title={copy.addCrop.heading}
      subtitle={copy.addCrop.subheading}
      backHref="/my-crops"
      hideBottomNav
    >
      <div className="mx-auto max-w-3xl space-y-6 pb-8">
        {/* Stepper Header */}
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-4 gap-2">
            {copy.addCrop.steps.map((label, idx) => {
              const stepNum = idx + 1;
              const isDone = step > stepNum;
              const isActive = step === stepNum;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (stepNum < step) setStep(stepNum);
                  }}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl p-1.5 text-center transition-colors',
                    stepNum < step ? 'cursor-pointer hover:bg-[#F3F8F1]' : 'cursor-default'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition-all',
                      isDone
                        ? 'bg-[#15803D] text-white'
                        : isActive
                          ? 'bg-[#DCFCE7] text-[#14532D] ring-2 ring-[#15803D]'
                          : 'bg-[#EFF4EC] text-[#6D8275]'
                    )}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : stepNum}
                  </span>
                  <span
                    className={cn(
                      'text-[11px] leading-tight sm:text-xs',
                      isActive || isDone ? 'font-bold text-[#14281D]' : 'font-medium text-[#6D8275]'
                    )}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EFE3]">
            <div
              className="h-full rounded-full bg-[#15803D] transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </Card>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
            {error}
          </div>
        ) : null}

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
          >
            {/* STEP 1: CROP DETAILS */}
            {step === 1 ? (
              <Card className="space-y-6 p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-extrabold text-[#14281D]">
                    1. Select Your Crop
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52665A]">
                    Choose a popular Bihar crop or add your own custom crop.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#6D8275]" />
                    <Input
                      value={cropSearch}
                      onChange={(e) => setCropSearch(e.target.value)}
                      placeholder="Search crops (e.g. Wheat, Makhana, Litchi, Rice...)"
                      className="pl-10"
                    />
                  </div>
                  <Button
                    type="button"
                    variant={isCustomCrop ? 'default' : 'outline'}
                    onClick={() => {
                      setIsCustomCrop(true);
                      setSelectedCropKey('custom');
                      setCropName('');
                      setCropNameHi('');
                      setVariety('');
                    }}
                    className="shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Custom Crop</span>
                  </Button>
                </div>

                {!isCustomCrop ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {filteredCatalog.map((item) => {
                      const active = selectedCropKey === item.key && !isCustomCrop;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => selectCatalogCrop(item.key)}
                          className={cn(
                            'group flex flex-col overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                            active
                              ? 'border-[#15803D] bg-[#F0FDF4] ring-2 ring-[#15803D]'
                              : 'border-[#E2EAE0] bg-white hover:border-[#A7D7B5]'
                          )}
                        >
                          <div className="relative h-20 w-full bg-[#EFF4EC]">
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                            {active ? (
                              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#15803D] text-white shadow-xs">
                                <Check className="h-3 w-3" />
                              </span>
                            ) : null}
                          </div>
                          <div className="p-2">
                            <p className="truncate text-xs font-bold text-[#14281D]">
                              {item.name}
                            </p>
                            <p className="truncate text-[10px] text-[#5E7467]">
                              {item.defaultSeason}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#BBF7D0] bg-[#F4FAF2] p-4">
                    <label className="mb-1.5 block text-xs font-bold text-[#14532D]">
                      Custom Crop Name
                    </label>
                    <Input
                      value={cropName}
                      onChange={(e) => {
                        setCropName(e.target.value);
                        setCropNameHi(e.target.value);
                      }}
                      placeholder="e.g. Turmeric, Moong Dal, Onion, Banana..."
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Crop Name
                    </label>
                    <Input
                      value={cropName}
                      onChange={(e) => setCropName(e.target.value)}
                      placeholder="Crop name"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Crop Variety
                    </label>
                    <Input
                      value={variety}
                      onChange={(e) => setVariety(e.target.value)}
                      placeholder="e.g. HD-2967, Pusa Bold"
                    />
                    {activeCatalogItem && !isCustomCrop ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeCatalogItem.popularVarieties.slice(0, 4).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setVariety(v)}
                            className={cn(
                              'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer',
                              variety === v
                                ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                                : 'border-[#DCE6DA] bg-white text-[#52665A] hover:border-[#15803D]'
                            )}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Season segmented cards */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#355241]">Season</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Kharif', 'Rabi', 'Zaid'] as Season[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSeason(s)}
                        className={cn(
                          'rounded-2xl border p-3 text-center transition-all cursor-pointer',
                          season === s
                            ? 'border-[#15803D] bg-[#DCFCE7]/70 text-[#14532D] ring-1 ring-[#15803D]'
                            : 'border-[#DCE6DA] bg-white text-[#42594B] hover:bg-[#F7FBF5]'
                        )}
                      >
                        <p className="text-sm font-extrabold">{s}</p>
                        <p className="text-[11px] text-[#52665A]">
                          {s === 'Kharif'
                            ? 'Jun – Oct'
                            : s === 'Rabi'
                              ? 'Nov – Mar'
                              : 'Mar – Jun'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Sowing Date
                    </label>
                    <Input
                      type="date"
                      value={sowingDate}
                      onChange={(e) => setSowingDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Current Growth Stage
                    </label>
                    <select
                      value={currentStageId}
                      onChange={(e) => setCurrentStageId(e.target.value as GrowthStageId)}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {GROWTH_STAGE_OPTIONS.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Cultivation Method
                    </label>
                    <Input
                      value={cultivationMethod}
                      onChange={(e) => setCultivationMethod(e.target.value)}
                      placeholder="e.g. Zero-Tillage, SRI"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Expected Harvest (Optional)
                    </label>
                    <Input
                      type="date"
                      value={expectedHarvestDate}
                      onChange={(e) => setExpectedHarvestDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Previous Crop (Optional)
                    </label>
                    <Input
                      value={previousCrop}
                      onChange={(e) => setPreviousCrop(e.target.value)}
                      placeholder="e.g. Rice, Maize"
                    />
                  </div>
                </div>
              </Card>
            ) : null}

            {/* STEP 2: LAND & LOCATION */}
            {step === 2 ? (
              <Card className="space-y-6 p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-extrabold text-[#14281D]">
                    2. Land & Location in Bihar
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52665A]">
                    Location & soil details help customize flood alerts, drainage tips, and local units.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Field Name
                    </label>
                    <Input
                      value={fieldName}
                      onChange={(e) => setFieldName(e.target.value)}
                      placeholder="e.g. Purab Tola Plot, Nahar Kinare"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Land Size
                    </label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={landSize}
                        onChange={(e) => setLandSize(e.target.value)}
                        className="w-28"
                      />
                      <div className="flex flex-1 flex-wrap gap-1.5">
                        {LAND_UNITS.map((unit) => (
                          <button
                            key={unit}
                            type="button"
                            onClick={() => setLandUnit(unit)}
                            className={cn(
                              'rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                              landUnit === unit
                                ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                                : 'border-[#DCE6DA] bg-white text-[#52665A]'
                            )}
                          >
                            {unit}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      State
                    </label>
                    <Input value={stateName} onChange={(e) => setStateName(e.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      District
                    </label>
                    <select
                      value={district}
                      onChange={(e) => {
                        const nextD = e.target.value;
                        setDistrict(nextD);
                        const found = BIHAR_DISTRICTS.find((d) => d.name === nextD);
                        if (found) {
                          setBlock(found.blocks[0]);
                          setSoilType(found.typicalSoil);
                        }
                      }}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {BIHAR_DISTRICTS.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Block
                    </label>
                    <Input
                      value={block}
                      onChange={(e) => setBlock(e.target.value)}
                      placeholder="Block name"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Village
                    </label>
                    <Input
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder="Village name"
                    />
                  </div>
                </div>

                {/* Quick block selector chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#5E7467]">
                    Popular blocks in {district}:
                  </span>
                  {districtInfo.blocks.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBlock(b)}
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer',
                        block === b
                          ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-[#DCE6DA] bg-white text-[#52665A]'
                      )}
                    >
                      {b}
                    </button>
                  ))}
                </div>

                {/* Visual Location Preview (No Map API) */}
                <div className="relative overflow-hidden rounded-3xl border border-[#CBE2C8] bg-gradient-to-br from-[#ECFDF5] via-[#F7FBF5] to-[#FEF9EC] p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#14532D] shadow-2xs">
                        <Compass className="h-3.5 w-3.5 text-[#15803D]" />
                        <span>Visual Field Location Preview</span>
                      </div>
                      <h4 className="text-base font-extrabold text-[#14281D]">
                        {fieldName.trim() || 'Your Plot'} · {village || 'Village'}, {block || districtInfo.blocks[0]}
                      </h4>
                      <p className="text-xs font-medium text-[#42594B]">
                        {district}, {stateName} · {districtInfo.zone}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl border border-[#D4E6D0] bg-white/90 px-4 py-3 shadow-2xs">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#14281D]">
                          {formatLandSize(Number.parseFloat(landSize) || 1, landUnit)}
                        </p>
                        <p className="text-[11px] text-[#52665A]">
                          Flood Risk: {districtInfo.floodRisk}
                        </p>
                      </div>
                    </div>
                  </div>
                  {/* Live Open-Meteo Field Climate Snapshot */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#D4E6D0] bg-white/85 px-3.5 py-2.5 text-xs">
                    {previewWeatherLoading ? (
                      <span className="inline-flex items-center gap-1.5 text-[#52665A]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#15803D]" />
                        Loading Open-Meteo climate & soil data for {village || district}...
                      </span>
                    ) : previewWeather ? (
                      <>
                        <Badge variant="default" className="text-[10px]">
                          Open-Meteo Live
                        </Badge>
                        <span className="font-bold text-[#14281D]">
                          {previewWeather.currentTemp}°C · {previewWeather.condition}
                        </span>
                        <span className="text-[#52665A]">
                          Humidity {previewWeather.humidity}% · Rain {previewWeather.rainProbability}%
                        </span>
                        {typeof previewWeather.soilMoistureTopPercent === 'number' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-sky-700">
                            <Droplets className="h-3 w-3" />
                            Topsoil {previewWeather.soilMoistureTopPercent}%
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-[#52665A]">
                        Live Open-Meteo weather will auto-sync for {district}.
                      </span>
                    )}
                  </div>
                  {/* Subtle decorative parcel grid */}
                  <div
                    aria-hidden
                    className="mt-3 grid grid-cols-6 gap-1.5 opacity-60"
                  >
                    <div className="h-2 rounded-full bg-[#15803D]" />
                    <div className="h-2 rounded-full bg-[#22C55E]" />
                    <div className="h-2 rounded-full bg-[#86EFAC]" />
                    <div className="h-2 rounded-full bg-[#BBF7D0]" />
                    <div className="h-2 rounded-full bg-amber-300" />
                    <div className="h-2 rounded-full bg-[#DCFCE7]" />
                  </div>
                </div>

                <FieldLocationPinPicker
                  latitude={pinnedLocation?.latitude}
                  longitude={pinnedLocation?.longitude}
                  pinnedLabel={pinnedLocation?.pinnedLabel}
                  fallbackLocationText={`${village || 'Village'}, ${district}, ${stateName}`}
                  onPinChange={(pin) => {
                    setPinnedLocation(pin);
                    if (pin) {
                      showToast(
                        'Field location pinned',
                        `${pin.pinnedLabel || 'Plot'} (${pin.latitude.toFixed(4)}°N, ${pin.longitude.toFixed(4)}°E)`
                      );
                    }
                  }}
                />

                {/* Soil Type */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#355241]">
                    Soil Type
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {SOIL_TYPES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSoilType(st)}
                        className={cn(
                          'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer',
                          soilType === st
                            ? 'border-[#15803D] bg-[#F0FDF4] text-[#14532D] ring-1 ring-[#15803D]'
                            : 'border-[#DCE6DA] bg-white text-[#42594B] hover:bg-[#FAFDF9]'
                        )}
                      >
                        <span>{st}</span>
                        {soilType === st ? (
                          <Check className="h-4 w-4 text-[#15803D]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-[#355241]">
                        Soil pH (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setSoilPh("I don't know")}
                        className="text-[11px] font-bold text-[#15803D] hover:underline cursor-pointer"
                      >
                        I don&apos;t know
                      </button>
                    </div>
                    <Input
                      value={soilPh}
                      onChange={(e) => setSoilPh(e.target.value)}
                      placeholder="e.g. 6.8 or I don't know"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Drainage Condition
                    </label>
                    <select
                      value={drainage}
                      onChange={(e) => setDrainage(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {DRAINAGE_CONDITIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Flood Susceptibility
                    </label>
                    <select
                      value={floodSusceptibility}
                      onChange={(e) => setFloodSusceptibility(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {FLOOD_SUSCEPTIBILITY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>
            ) : null}

            {/* STEP 3: FARMING CONDITIONS */}
            {step === 3 ? (
              <Card className="space-y-6 p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-extrabold text-[#14281D]">
                    3. Farming & Growing Conditions
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52665A]">
                    Select what applies — tap &ldquo;I don&apos;t know&rdquo; anytime you aren&apos;t sure.
                  </p>
                </div>

                {/* Irrigation Source */}
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#355241]">
                    <Droplets className="h-4 w-4 text-sky-600" />
                    <span>Irrigation Source</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {IRRIGATION_SOURCES.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setIrrigationSource(src)}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer',
                          irrigationSource === src
                            ? 'border-[#15803D] bg-[#F0FDF4] text-[#14532D] ring-1 ring-[#15803D]'
                            : 'border-[#DCE6DA] bg-white text-[#42594B]'
                        )}
                      >
                        {src}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Irrigation Method
                    </label>
                    <select
                      value={irrigationMethod}
                      onChange={(e) => setIrrigationMethod(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {IRRIGATION_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Water Availability
                    </label>
                    <select
                      value={waterAvailability}
                      onChange={(e) => setWaterAvailability(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {WATER_AVAILABILITY_OPTIONS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-[#355241]">
                        Last Irrigation Date
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setDontKnowIrrigationDate((v) => !v);
                          setLastIrrigationDate('');
                        }}
                        className={cn(
                          'text-[11px] font-bold cursor-pointer',
                          dontKnowIrrigationDate ? 'text-[#15803D] underline' : 'text-[#52665A]'
                        )}
                      >
                        {dontKnowIrrigationDate ? "Using: I don't know" : "I don't know"}
                      </button>
                    </div>
                    <Input
                      type="date"
                      disabled={dontKnowIrrigationDate}
                      value={lastIrrigationDate}
                      onChange={(e) => setLastIrrigationDate(e.target.value)}
                    />
                  </div>
                </div>

                {/* Fertilizers Already Applied */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#355241]">
                    Fertilizers Already Applied
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {FERTILIZER_OPTIONS.map((f) => {
                      const active = fertilizersApplied.includes(f);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => toggleFertilizer(f)}
                          className={cn(
                            'rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                            active
                              ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                              : 'border-[#DCE6DA] bg-white text-[#42594B] hover:border-[#15803D]'
                          )}
                        >
                          {active ? '✓ ' : ''}
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-[#355241]">
                        Last Fertilizer Date
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setDontKnowFertilizerDate((v) => !v);
                          setLastFertilizerDate('');
                        }}
                        className={cn(
                          'text-[11px] font-bold cursor-pointer',
                          dontKnowFertilizerDate ? 'text-[#15803D] underline' : 'text-[#52665A]'
                        )}
                      >
                        {dontKnowFertilizerDate ? "Using: I don't know" : "I don't know"}
                      </button>
                    </div>
                    <Input
                      type="date"
                      disabled={dontKnowFertilizerDate}
                      value={lastFertilizerDate}
                      onChange={(e) => setLastFertilizerDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Previous Pesticide Application
                    </label>
                    <Input
                      value={previousPesticide}
                      onChange={(e) => setPreviousPesticide(e.target.value)}
                      placeholder="e.g. None, Neem oil, or I don't know"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Existing Disease / Pest Symptoms
                    </label>
                    <select
                      value={existingSymptoms}
                      onChange={(e) => setExistingSymptoms(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {SYMPTOM_PRESETS.map((sym) => (
                        <option key={sym} value={sym}>
                          {sym}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Current Crop Condition
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['Excellent', 'Good', 'Needs Attention', 'Stressed'].map((cond) => (
                        <button
                          key={cond}
                          type="button"
                          onClick={() => setCropCondition(cond)}
                          className={cn(
                            'rounded-xl border px-2 py-2.5 text-[11px] font-bold transition-colors cursor-pointer',
                            cropCondition === cond
                              ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                              : 'border-[#DCE6DA] bg-white text-[#52665A]'
                          )}
                        >
                          {cond}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Farming Preference
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Organic', 'Conventional', 'Mixed'] as const).map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => setFarmingPreference(pref)}
                          className={cn(
                            'flex items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition-colors cursor-pointer',
                            farmingPreference === pref
                              ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                              : 'border-[#DCE6DA] bg-white text-[#52665A]'
                          )}
                        >
                          <Leaf className="h-3.5 w-3.5" />
                          <span>{pref}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                      Farming Budget (Optional)
                    </label>
                    <Input
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. ₹15,000 / acre"
                    />
                  </div>
                </div>
              </Card>
            ) : null}

            {/* STEP 4: REVIEW & GENERATE */}
            {step === 4 ? (
              <div className="space-y-4">
                <Card className="p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#14281D]">
                        4. Review & Generate Your Crop Plan
                      </h2>
                      <p className="text-xs sm:text-sm text-[#52665A]">
                        Verify your crop details before KrishiIQ builds your stage-by-stage schedule.
                      </p>
                    </div>
                    <Badge variant="amber">Demo AI Plan</Badge>
                  </div>

                  <div className="space-y-4">
                    {/* Summary 1 */}
                    <div className="rounded-2xl border border-[#DCE6DA] bg-[#FAFDF9] p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-[#14532D]">
                          Crop Details
                        </h3>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-[#5E7467]">Crop:</span>
                          <p className="font-bold text-[#14281D]">
                            {cropName} ({variety || 'Standard'})
                          </p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Season:</span>
                          <p className="font-bold text-[#14281D]">{season}</p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Sowing Date:</span>
                          <p className="font-bold text-[#14281D]">
                            {formatReadableDate(sowingDate)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Stage:</span>
                          <p className="font-bold text-[#14281D]">
                            {GROWTH_STAGE_OPTIONS.find((g) => g.id === currentStageId)?.label}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Method:</span>
                          <p className="font-bold text-[#14281D]">{cultivationMethod}</p>
                        </div>
                      </div>
                    </div>

                    {/* Summary 2 */}
                    <div className="rounded-2xl border border-[#DCE6DA] bg-[#FAFDF9] p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-[#14532D]">
                          Field & Location
                        </h3>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-[#5E7467]">Field Name:</span>
                          <p className="font-bold text-[#14281D]">{fieldName}</p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Land Size:</span>
                          <p className="font-bold text-[#14281D]">
                            {formatLandSize(Number.parseFloat(landSize) || 1, landUnit)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Location:</span>
                          <p className="font-bold text-[#14281D]">
                            {village}, {block}, {district}
                          </p>
                          {pinnedLocation ? (
                            <p className="text-[11px] font-semibold text-[#15803D]">
                              Pinned: {pinnedLocation.latitude.toFixed(4)}°N, {pinnedLocation.longitude.toFixed(4)}°E
                            </p>
                          ) : null}
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Soil Type:</span>
                          <p className="font-bold text-[#14281D]">{soilType}</p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Drainage:</span>
                          <p className="font-bold text-[#14281D]">
                            {drainage.split('(')[0].trim()}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Summary 3 */}
                    <div className="rounded-2xl border border-[#DCE6DA] bg-[#FAFDF9] p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-[#14532D]">
                          Growing Conditions
                        </h3>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-[#5E7467]">Irrigation:</span>
                          <p className="font-bold text-[#14281D]">{irrigationSource}</p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Fertilizers:</span>
                          <p className="font-bold text-[#14281D]">
                            {fertilizersApplied.join(', ')}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Condition:</span>
                          <p className="font-bold text-[#14281D]">{cropCondition}</p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Symptoms:</span>
                          <p className="font-bold text-[#14281D]">{existingSymptoms}</p>
                        </div>
                        <div>
                          <span className="text-[#5E7467]">Preference:</span>
                          <p className="font-bold text-[#14281D]">{farmingPreference}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Wizard Footer Navigation */}
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              setError(null);
              if (step === 1) {
                router.push('/my-crops');
              } else {
                setStep((s) => s - 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <ArrowLeft className="h-4.5 w-4.5" />
            <span>{step === 1 ? 'Cancel' : copy.addCrop.previous}</span>
          </Button>

          {step < 4 ? (
            <Button type="button" size="lg" onClick={handleNext}>
              <span>{copy.addCrop.continue}</span>
              <ArrowRight className="h-4.5 w-4.5" />
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              onClick={handleGeneratePlan}
              disabled={generating}
              className="bg-gradient-to-r from-[#15803D] to-[#14532D] px-6 shadow-md"
            >
              <Sparkles className="h-4.5 w-4.5 text-amber-300" />
              <span>{copy.addCrop.generatePlan}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Animated Mock AI Analysis Modal */}
      {generating ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F2417]/65 p-4 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-3xl border border-[#BBF7D0] bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
              <Sprout className="h-8 w-8 animate-bounce" />
            </div>
            <h3 className="text-center text-xl font-extrabold text-[#14281D]">
              Creating Your {cropName} Plan
            </h3>
            <p className="mt-1 text-center text-xs font-medium text-[#52665A]">
              Simulated AI agronomic setup for {village}, {district}
            </p>

            <div className="mt-6 space-y-3">
              {ANALYSIS_STEPS.map((label, idx) => {
                const done = analysisPhase > idx;
                const active = analysisPhase === idx;
                return (
                  <div
                    key={label}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition-all',
                      done
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
                        : active
                          ? 'border-[#15803D] bg-white text-[#14281D] shadow-xs'
                          : 'border-[#E6EFE4] bg-[#FAFDF9] text-[#7E9285]'
                    )}
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                    ) : active ? (
                      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#15803D]" />
                    ) : (
                      <span className="h-5 w-5 shrink-0 rounded-full border border-[#CBD8C9]" />
                    )}
                    <span className="font-semibold">{label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AppShell>
  );
}

import { deriveCropWeatherInsights } from '@/lib/open-meteo';
import type { ChatMessage, Crop, DiagnosisReport, WeatherData } from '@/types/krishi';
import { formatLandSize } from './bihar-locations';

export function generateContextualAssistantReply(
  crop: Crop,
  question: string,
  weather: WeatherData | null
): Omit<ChatMessage, 'id' | 'timestamp' | 'role'> {
  const q = question.toLowerCase();
  const landLabel = formatLandSize(crop.landSize, crop.landUnit);
  const insights = weather ? deriveCropWeatherInsights(crop, weather) : null;

  const currentTemp = weather?.currentTemp;
  const currentCondition = weather?.condition ?? 'Current local conditions';
  const currentHumidity = weather?.humidity;
  const tomorrow = weather?.forecast[1];
  const tomorrowRainProb = tomorrow?.rainProbability ?? weather?.rainProbability ?? 0;
  const soilMoisturePct =
    insights?.soilMoisturePercent ?? crop.management.irrigation.soilMoisturePercent;
  const soilMoistureStatus =
    insights?.soilMoistureStatus ?? crop.management.irrigation.soilMoistureStatus;
  const upcomingWeatherText =
    insights?.upcomingWeather ?? crop.management.weatherImpact.upcomingWeather;
  const precautions =
    insights?.precautions ?? crop.management.weatherImpact.precautions;
  const primaryRisk =
    insights?.risks[0] ?? crop.management.weatherImpact.risks[0];

  if (q.includes('irrigat') || q.includes('water') || q.includes('sinchai') || q.includes('सिंचाई')) {
    const rainExpectedSoon = tomorrowRainProb >= 50 || (weather?.rainProbability ?? 0) >= 50;
    return {
      content: `Based on your **${crop.name} (${crop.variety})** in **${crop.fieldName}** (${landLabel}) at **${crop.currentStageName}**:\n\n- **Topsoil Moisture (Open-Meteo 0–7 cm):** ${soilMoisturePct}% (${soilMoistureStatus}${insights ? `, ${insights.soilMoistureRaw.toFixed(3)} m³/m³` : ''})\n- **Last Logged Irrigation:** ${crop.management.irrigation.lastIrrigation}\n- **Weather & ET₀:** ${
        weather
          ? `${currentCondition} (${currentTemp}°C), ET₀ ${(insights?.et0Mm ?? 0).toFixed(1)} mm/day, ${tomorrow ? `${tomorrow.day} (${tomorrow.dateLabel}): ${tomorrow.condition} (${tomorrow.rainProbability}% rain)` : `${weather.rainProbability}% rain chance today`}`
          : 'Live Open-Meteo data loading'
      }\n\n**Recommendation:** ${
        insights?.irrigationAdvice ??
        (rainExpectedSoon
          ? `Hold irrigation right now (${tomorrowRainProb}% rain expected). Check topsoil moisture at 5 cm depth once showers pass.`
          : `Follow ${crop.management.irrigation.waterRequirement} when topsoil moisture falls below target.`)
      }`,
      structured: {
        summary: `${insights?.irrigationAdvice ?? `Moisture at ${soilMoisturePct}% (${soilMoistureStatus})`}`,
        actions: [
          ...precautions.slice(0, 2),
          `Target ${crop.management.irrigation.waterRequirement} via ${crop.conditions.irrigationSource.toLowerCase()}.`,
        ],
        caution: rainExpectedSoon
          ? 'Avoid irrigating right before rain—waterlogging slows root oxygen and encourages fungal blight.'
          : 'Irrigate in early morning or evening hours to reduce evaporation loss.',
      },
      followUps: [
        'When should I apply fertilizer?',
        'How will rainfall affect my crop?',
        'Why are my crop leaves turning yellow?',
      ],
    };
  }

  if (q.includes('fertilizer') || q.includes('urea') || q.includes('dap') || q.includes('khad') || q.includes('खाद')) {
    const rainHold = tomorrowRainProb >= 50 || (weather?.rainProbability ?? 0) >= 50;
    return {
      content: `Here is the nutrient plan for **${crop.name}** in **${crop.location.district}** (${crop.location.soilType}):\n\n- **Already Applied:** ${crop.management.fertilizer.history}\n- **Next Recommended Dose:** ${crop.management.fertilizer.upcomingApplication}\n- **Moisture & Weather Context:** Topsoil moisture is **${soilMoisturePct}%** (${soilMoistureStatus})${weather ? `, ${weather.currentTemp}°C, ${tomorrow ? `${tomorrow.rainProbability}% rain chance on ${tomorrow.dateLabel}` : `${weather.rainProbability}% rain today`}` : ''}.\n\n**Timing Advice:** ${
        rainHold
          ? 'Hold Urea broadcasting until expected rainfall settles and surface water drains so nitrogen does not leach.'
          : 'Apply during cool morning or late afternoon hours when soil is moist (not flooded) and foliage is dry.'
      }`,
      structured: {
        summary: `Next dose: ${crop.management.fertilizer.upcomingApplication}`,
        actions: [
          'Apply in cool morning or late afternoon hours when leaves are dry.',
          'Follow balanced NPK guideline: ' + crop.management.fertilizer.npkRecommendation,
        ],
        caution: 'Never apply Urea onto standing surface water or wet dew-soaked foliage.',
      },
      followUps: [
        'Should I irrigate my crop today?',
        'Why are my crop leaves turning yellow?',
        'How can I improve crop yield?',
      ],
    };
  }

  if (q.includes('yellow') || q.includes('spot') || q.includes('leaf') || q.includes('blight') || q.includes('disease') || q.includes('पील')) {
    return {
      content: `Leaf yellowing in **${crop.name}** at **${crop.currentStageName}**${weather ? ` (current weather: ${weather.currentTemp}°C, ${weather.humidity}% RH)` : ''} usually stems from one of three causes:\n\n1. **Nitrogen or Micronutrient Gap:** Lower older leaves fade uniformly pale yellow.\n2. **Soil Moisture Imbalance:** Current topsoil moisture is **${soilMoisturePct}%** (${soilMoistureStatus})—excess moisture restricts root aeration.\n3. **Fungal / Pest Pressure:** ${crop.management.pestDisease.potentialRisks[0] ?? 'Fungal leaf spots'}.\n\n**Next Step:** Inspect whether yellowing starts from leaf tips (nutrient/water) or shows spots/powdery streaks (disease). Snap a close-up photo in **Diagnosis** for Gemini Vision inspection.`,
      structured: {
        summary: `Monitor for: ${crop.management.pestDisease.potentialRisks.join(' · ')}`,
        actions: [
          'Inspect 10 plants across field corners and shaded ridges.',
          crop.management.pestDisease.preventiveTip,
        ],
        caution: 'Do not spray chemical fungicides without confirming symptom patterns or consulting local KVK.',
      },
      followUps: [
        'How will rainfall affect my crop?',
        'When should I apply fertilizer?',
        'Should I irrigate my crop today?',
      ],
    };
  }

  if (q.includes('rain') || q.includes('weather') || q.includes('fog') || q.includes('बारिश') || q.includes('मौसम')) {
    return {
      content: `Live Open-Meteo weather outlook for **${crop.location.block}, ${crop.location.district}**:\n\n- **Current:** ${weather ? `${currentTemp}°C, ${currentCondition}, ${currentHumidity}% humidity, ${weather.windSpeed} km/h wind` : 'Loading live forecast...'}\n- **Tomorrow${tomorrow ? ` (${tomorrow.dateLabel})` : ''}:** ${tomorrow ? `${tomorrow.condition} (${tomorrow.rainProbability}% chance, ${tomorrow.precipitationMm ?? 0} mm), high ${tomorrow.highTemp}°C / low ${tomorrow.lowTemp}°C` : 'Check forecast panel'}\n- **Soil & Crop Impact:** ${upcomingWeatherText}\n\n**Action Plan:** ${precautions.join(' ')}`,
      structured: {
        summary: weather
          ? `${currentTemp}°C ${currentCondition} · ${tomorrow ? `${tomorrow.rainProbability}% Rain ${tomorrow.day}` : `${weather.rainProbability}% Rain Today`}`
          : 'Weather Impact Summary',
        actions: precautions,
        caution: primaryRisk,
      },
      followUps: [
        'Should I irrigate my crop today?',
        'Why are my crop leaves turning yellow?',
        'When should I harvest my crop?',
      ],
    };
  }

  if (q.includes('harvest') || q.includes('yield') || q.includes('कटाई') || q.includes('पैदावार')) {
    return {
      content: `Projected harvest & yield outlook for **${crop.name} (${crop.variety})**:\n\n- **Estimated Window:** ${crop.management.harvestPrep.window}\n- **Yield Outlook:** ${crop.management.harvestPrep.estimatedYield}\n- **Current Progress:** ${crop.lifecycleProgress}% complete (${crop.currentStageName})\n\n**To maximize grain/produce quality right now:** Keep moisture steady (${soilMoisturePct}% current topsoil moisture) without waterlogging, finish timely split nutrition during active growth, and keep bund weeds clear.`,
      structured: {
        summary: `Target Window: ${crop.management.harvestPrep.window}`,
        actions: crop.management.harvestPrep.checklist.map((item) => item.text),
      },
      followUps: [
        'How can I improve crop yield?',
        'When should I apply fertilizer?',
        'Should I irrigate my crop today?',
      ],
    };
  }

  return {
    content: `Here is your personalized status check for **${crop.name} (${crop.variety})** in **${crop.fieldName}** (${landLabel}):\n\n- **Stage:** ${crop.currentStageName} (${crop.lifecycleProgress}% lifecycle)\n- **Soil & Moisture:** ${crop.location.soilType} · **${soilMoisturePct}%** (${soilMoistureStatus})\n- **Live Weather:** ${weather ? `${currentTemp}°C, ${currentCondition} (${weather.rainProbability}% rain chance)` : upcomingWeatherText}\n- **Immediate Priority:** ${crop.nextActivity}\n\n${precautions[0] ?? 'Keep bund drainage outlets clear and scout weekly.'}`,
    structured: {
      summary: `${crop.name} · ${crop.currentStageName}`,
      actions: [
        crop.nextActivity,
        ...precautions.slice(0, 1),
      ],
    },
    followUps: [
      'Should I irrigate my crop today?',
      'When should I apply fertilizer?',
      'How will rainfall affect my crop?',
    ],
  };
}

export function generateMockDiagnosisReport(params: {
  crop?: Crop;
  customCropName?: string;
  imageUrl: string;
  symptomsDescription: string;
  symptomsDuration: string;
  referenceDate: string;
}): DiagnosisReport {
  const cropLabel = params.crop
    ? `${params.crop.name} (${params.crop.variety})`
    : params.customCropName || 'Unregistered Crop Specimen';
  const key = params.crop?.cropKey || cropLabel.toLowerCase();
  const symText = params.symptomsDescription.toLowerCase();

  let suspectedDisease = 'Early Fungal Leaf Spot / Nutrient Stress (Demo)';
  let severity: DiagnosisReport['severity'] = 'Moderate';
  let confidencePercent = 82;
  let identifiedSymptoms = [
    'Localized chlorotic yellowing and scattered necrotic spots on leaf blade',
    'Higher symptom density on older lower foliage',
    'Moisture-sensitive edge discoloration',
  ];
  let alternativeCauses = [
    'Early Potassium or Nitrogen translocation stress',
    'Morning dew & fog scald under cool December mornings',
  ];
  let immediateActions = [
    'Remove heavily spotted older leaves to reduce spore carryover.',
    'Keep field drainage open before tomorrow’s expected rain.',
    'Monitor 10 neighboring plants over the next 48 hours.',
  ];
  let treatmentConsiderations = [
    'Consult your nearest Krishi Vigyan Kendra (KVK) before choosing targeted sprays.',
    'If early fungal spread continues after rain, discuss a preventive contact spray in dry afternoon hours.',
  ];

  if (key.includes('wheat') || symText.includes('rust') || symText.includes('stripe')) {
    suspectedDisease = 'Suspected Wheat Yellow Stripe Rust (Pila Ratua)';
    severity = symText.includes('spread') || params.symptomsDuration === '2+ weeks' ? 'High' : 'Moderate';
    confidencePercent = 87;
    identifiedSymptoms = [
      'Linear yellow-orange pustule streaks arranged parallel to leaf veins',
      'Powdery yellow dust visible when leaf surface is gently rubbed',
      'Mild premature drying along upper leaf margin',
    ];
    alternativeCauses = [
      'Early Nitrogen or Sulphur deficiency (uniform yellowing without powder)',
      'Spot blotch caused by warm humid soil splash',
    ];
    immediateActions = [
      'Mark the affected pocket and inspect surrounding 5-meter radius immediately.',
      'Avoid overhead irrigation or walking through wet morning dew between plots.',
      'Check drainage outlets ahead of forecasted 6 Dec rainfall.',
    ];
    treatmentConsiderations = [
      'Verify pustules with your block agriculture coordinator or KVK expert.',
      'Recommended field management typically evaluates targeted triazole/strobilurin options only when threshold exceeds 5% incidence.',
    ];
  } else if (key.includes('potato') || symText.includes('blight') || symText.includes('dark') || symText.includes('brown')) {
    suspectedDisease = 'Suspected Potato Early / Late Blight (Jhulsa)';
    severity = 'High';
    confidencePercent = 85;
    identifiedSymptoms = [
      'Water-soaked dark brown to black lesions starting near leaf tips and margins',
      'Pale yellowish-green halo bordering active dark patches',
      'Potential white cottony growth on leaf underside after morning fog',
    ];
    alternativeCauses = [
      'Early Blight concentric target rings (Alternaria solani)',
      'Localized fertilizer burn or mechanical ridge bruising',
    ];
    immediateActions = [
      'Stop furrow irrigation immediately ahead of Sunday rain and Monday mist.',
      'Ensure furrow ends drain completely into side trenches.',
      'Pluck and safely bury severely blighted lower leaves away from plot.',
    ];
    treatmentConsiderations = [
      'High-humidity fog windows escalate blight quickly—seek KVK confirmation promptly.',
      'Preventive protective sprays are generally scheduled strictly during dry, calm daylight windows.',
    ];
  } else if (key.includes('mustard') || symText.includes('aphid') || symText.includes('insect') || symText.includes('curl')) {
    suspectedDisease = 'Mustard Aphid (Maho) & Early Alternaria Watch';
    severity = 'Moderate';
    confidencePercent = 83;
    identifiedSymptoms = [
      'Clustered sap-sucking colonies along tender flower shoots and buds',
      'Slight curling of apical leaves and sticky honeydew sheen',
    ];
    alternativeCauses = [
      'Transient moisture stress during peak flowering',
      'Early Boron deficiency affecting bud uniformity',
    ];
    immediateActions = [
      'Clip and destroy heavily colonized border twigs manually.',
      'Place 6–8 yellow sticky traps per acre to capture winged aphids.',
    ];
    treatmentConsiderations = [
      'Prefer Neem oil (Azadirachtin 1500 ppm) late in the evening so honeybees stay safe.',
      'Escalate only if >20% central shoots show dense colonies.',
    ];
  }

  const baseDt = new Date(`${params.referenceDate}T00:00:00`);
  const followUpDate = Number.isNaN(baseDt.getTime())
    ? '2026-12-08'
    : new Date(baseDt.getTime() + 3 * 86400000).toISOString().slice(0, 10);

  return {
    id: `diag-${Date.now()}`,
    cropId: params.crop?.id,
    cropName: cropLabel,
    fieldName: params.crop?.fieldName,
    imageUrl: params.imageUrl,
    suspectedDisease,
    severity,
    confidencePercent,
    symptomsDescription:
      params.symptomsDescription || 'Visible leaf discoloration and localized spots observed in field.',
    symptomsDuration: params.symptomsDuration || '3–5 days',
    identifiedSymptoms,
    alternativeCauses,
    immediateActions,
    treatmentConsiderations,
    preventiveMeasures: [
      'Avoid excessive nitrogen top-dressing during high-humidity periods.',
      'Keep bund drainage clean to prevent prolonged standing water.',
      'Re-scan affected area after 72 hours to track recovery.',
    ],
    followUpDate,
    createdAt: params.referenceDate,
    savedToCrop: Boolean(params.crop),
  };
}

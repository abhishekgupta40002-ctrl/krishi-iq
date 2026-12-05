import type { LandUnit } from '@/types/krishi';

export interface BiharDistrictInfo {
  name: string;
  zone: string;
  blocks: string[];
  typicalSoil: string;
  floodRisk: 'Low' | 'Moderate' | 'High';
}

export const BIHAR_DISTRICTS: BiharDistrictInfo[] = [
  {
    name: 'Patna',
    zone: 'South Bihar Alluvial Plain',
    blocks: ['Bihta', 'Danapur', 'Phulwari Sharif', 'Bikram', 'Masaurhi', 'Barh', 'Mokama'],
    typicalSoil: 'Indo-Gangetic Alluvial Loam',
    floodRisk: 'Moderate',
  },
  {
    name: 'Muzaffarpur',
    zone: 'North-West Alluvial Plain',
    blocks: ['Kanti', 'Mushahari', 'Motipur', 'Sakra', 'Bochahan', 'Kurhani', 'Minapur'],
    typicalSoil: 'Calcareous Alluvial Loam',
    floodRisk: 'High',
  },
  {
    name: 'Nalanda',
    zone: 'South Bihar Alluvial Plain',
    blocks: ['Bihar Sharif', 'Rajgir', 'Hilsa', 'Asthawan', 'Silao', 'Harnaut', 'Islampur'],
    typicalSoil: 'Fertile Clay Loam',
    floodRisk: 'Low',
  },
  {
    name: 'Darbhanga',
    zone: 'North-East & Central Alluvial Plain',
    blocks: ['Bahadurpur', 'Keoti', 'Singhwara', 'Jale', 'Benipur', 'Manigachhi', 'Biraul'],
    typicalSoil: 'Lowland Silty Loam',
    floodRisk: 'High',
  },
  {
    name: 'Gaya',
    zone: 'South Bihar Alluvial & Vindhyan Margin',
    blocks: ['Bodh Gaya', 'Sherghati', 'Tekari', 'Belaganj', 'Wazirganj', 'Dobhi'],
    typicalSoil: 'Sandy Loam & Red-Yellow Loam',
    floodRisk: 'Low',
  },
  {
    name: 'Bhagalpur',
    zone: 'South Bihar Diara & Alluvial Belt',
    blocks: ['Sabour', 'Sultanganj', 'Kahalgaon', 'Naugachhia', 'Nathnagar', 'Pirpainti'],
    typicalSoil: 'Gangetic Diara Silty Loam',
    floodRisk: 'High',
  },
  {
    name: 'Begusarai',
    zone: 'North-Central Gangetic Plain',
    blocks: ['Barauni', 'Teghra', 'Bakhri', 'Ballia', 'Cheria Bariarpur', 'Matihani'],
    typicalSoil: 'Sandy Loam & Alluvial',
    floodRisk: 'Moderate',
  },
  {
    name: 'Samastipur',
    zone: 'North-West Alluvial Plain',
    blocks: ['Pusa', 'Tajpur', 'Dalsinghsarai', 'Rosera', 'Kalyanpur', 'Ujiarpur'],
    typicalSoil: 'Calcareous Sandy Loam',
    floodRisk: 'Moderate',
  },
  {
    name: 'Purnia',
    zone: 'Kosi-Mahananda Alluvial Basin',
    blocks: ['Kasba', 'Banmankhi', 'Dhamdaha', 'Rupauli', 'Baisi', 'Jalalgarh'],
    typicalSoil: 'Acidic-Neutral Alluvial Loam',
    floodRisk: 'High',
  },
  {
    name: 'Vaishali',
    zone: 'North-West Alluvial Plain',
    blocks: ['Hajipur', 'Mahnar', 'Lalganj', 'Mahua', 'Bidupur', 'Raghopur'],
    typicalSoil: 'Rich Gangetic Alluvial Loam',
    floodRisk: 'Moderate',
  },
  {
    name: 'Rohtas',
    zone: 'Sone Canal Command Belt',
    blocks: ['Sasaram', 'Dehri', 'Bikramganj', 'Nokha', 'Kargahar', 'Kochas'],
    typicalSoil: 'Heavy Clay Loam',
    floodRisk: 'Low',
  },
  {
    name: 'Madhubani',
    zone: 'Mithila Floodplain',
    blocks: ['Jhanjharpur', 'Benipatti', 'Jainagar', 'Phulparas', 'Pandaul', 'Rahika'],
    typicalSoil: 'Lowland Silty Clay',
    floodRisk: 'High',
  },
  {
    name: 'Saran',
    zone: 'Gandak-Ghaghara Doab',
    blocks: ['Chapra', 'Sonepur', 'Marhaura', 'Revelganj', 'Parsa', 'Ekma'],
    typicalSoil: 'Alluvial Silty Loam',
    floodRisk: 'Moderate',
  },
  {
    name: 'East Champaran',
    zone: 'North-West Terai & Gandak Plain',
    blocks: ['Motihari', 'Chakia', 'Raxaul', 'Areraj', 'Dhaka', 'Mehsi'],
    typicalSoil: 'Deep Calcareous Loam',
    floodRisk: 'High',
  },
  {
    name: 'West Champaran',
    zone: 'Terai Foothills & Sugarcane Belt',
    blocks: ['Bettiah', 'Narkatiaganj', 'Bagaha', 'Chanpatia', 'Lauriya', 'Ramnagar'],
    typicalSoil: 'Terai Sandy Loam',
    floodRisk: 'Moderate',
  },
];

export const SOIL_TYPES = [
  'Indo-Gangetic Alluvial Loam',
  'Clay Loam (Kewal / Karail)',
  'Sandy Loam (Balusundari)',
  'Silty Loam (Diara / Tal)',
  'Red & Yellow Upland Soil',
  "I don't know",
];

export const DRAINAGE_CONDITIONS = [
  'Well-drained (Water drains within hours)',
  'Moderate drainage (Drains in 1–2 days)',
  'Poor drainage (Prone to standing water)',
  "I don't know",
];

export const FLOOD_SUSCEPTIBILITY_OPTIONS = [
  'Low (Elevated / Safe from floods)',
  'Moderate (Occasional monsoon waterlogging)',
  'High (Low-lying / Riverbank / Flood-prone)',
  "I don't know",
];

export const IRRIGATION_SOURCES = [
  'Borewell / Tubewell',
  'Canal (Sone / Gandak / Kosi)',
  'Village Pond / Talab',
  'Rainfed only',
  'River / Lift Irrigation',
  "I don't know",
];

export const IRRIGATION_METHODS = [
  'Flood / Surface Basin',
  'Furrow / Ridge Irrigation',
  'Sprinkler Irrigation',
  'Drip Irrigation',
  'Manual / Bucket',
  "I don't know",
];

export const WATER_AVAILABILITY_OPTIONS = [
  'Abundant (Available anytime)',
  'Adequate (Scheduled / Shared)',
  'Limited (Scarce in dry weeks)',
  "I don't know",
];

export const FERTILIZER_OPTIONS = [
  'Urea (Nitrogen)',
  'DAP (Phosphorus)',
  'MOP (Potash)',
  'SSP (Single Super Phosphate)',
  'NPK Complex (12:32:16)',
  'Zinc Sulphate / Boron',
  'Vermicompost / FYM (Gobar Khad)',
  'None applied yet',
  "I don't know",
];

export const SYMPTOM_PRESETS = [
  'None visible (Healthy crop)',
  'Yellowing of lower leaves',
  'Yellow-orange powdery stripes on leaves',
  'Brown or black circular spots',
  'Curling or wilting leaves',
  'White powdery coating',
  'Insect holes / chewed margins',
  "I don't know",
];

export const LAND_UNITS: LandUnit[] = ['Acre', 'Hectare', 'Bigha', 'Katha', 'Decimal'];

export function toAcres(size: number, unit: LandUnit): number {
  switch (unit) {
    case 'Acre':
      return size;
    case 'Hectare':
      return size * 2.47105;
    case 'Bigha':
      return size * 0.625; // Standard Bihar Bigha (~20 Katha = 0.625 Acre)
    case 'Katha':
      return size * 0.03125; // ~1/32 Acre in Central Bihar
    case 'Decimal':
      return size * 0.01; // 100 Decimal = 1 Acre
  }
}

export function fromAcres(acres: number, unit: LandUnit): number {
  switch (unit) {
    case 'Acre':
      return acres;
    case 'Hectare':
      return acres / 2.47105;
    case 'Bigha':
      return acres / 0.625;
    case 'Katha':
      return acres / 0.03125;
    case 'Decimal':
      return acres / 0.01;
  }
}

export function formatLandSize(size: number, unit: LandUnit): string {
  const rounded = Number.isInteger(size) ? size.toString() : size.toFixed(2).replace(/\.?0+$/, '');
  return `${rounded} ${unit}${size !== 1 && unit !== 'Katha' && unit !== 'Bigha' ? 's' : ''}`;
}

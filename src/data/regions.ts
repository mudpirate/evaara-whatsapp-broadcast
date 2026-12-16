export type StateName = 'Maharashtra' | 'Goa' | 'Karnataka';

export interface StateInfo {
  name: StateName;
  code: string;
  districts: string[];
}

/**
 * District master list. Maharashtra carries all 36 districts; Goa and Karnataka
 * are included as the initial scale-out states. Add more states here and the
 * whole UI (dropdowns, cards, analytics) picks them up automatically.
 */
export const STATES: StateInfo[] = [
  {
    name: 'Maharashtra',
    code: 'MH',
    districts: [
      'Ahmednagar',
      'Akola',
      'Amravati',
      'Aurangabad',
      'Beed',
      'Bhandara',
      'Buldhana',
      'Chandrapur',
      'Dhule',
      'Gadchiroli',
      'Gondia',
      'Hingoli',
      'Jalgaon',
      'Jalna',
      'Kolhapur',
      'Latur',
      'Mumbai City',
      'Mumbai Suburban',
      'Nagpur',
      'Nanded',
      'Nandurbar',
      'Nashik',
      'Osmanabad',
      'Palghar',
      'Parbhani',
      'Pune',
      'Raigad',
      'Ratnagiri',
      'Sangli',
      'Satara',
      'Sindhudurg',
      'Solapur',
      'Thane',
      'Wardha',
      'Washim',
      'Yavatmal',
    ],
  },
  {
    name: 'Goa',
    code: 'GA',
    districts: ['North Goa', 'South Goa'],
  },
  {
    name: 'Karnataka',
    code: 'KA',
    districts: [
      'Bagalkot',
      'Ballari',
      'Belagavi',
      'Bengaluru Rural',
      'Bengaluru Urban',
      'Bidar',
      'Chamarajanagar',
      'Chikkaballapur',
      'Chikkamagaluru',
      'Chitradurga',
      'Dakshina Kannada',
      'Davanagere',
      'Dharwad',
      'Gadag',
      'Hassan',
      'Haveri',
      'Kalaburagi',
      'Kodagu',
      'Kolar',
      'Koppal',
      'Mandya',
      'Mysuru',
      'Raichur',
      'Ramanagara',
      'Shivamogga',
      'Tumakuru',
      'Udupi',
      'Uttara Kannada',
      'Vijayapura',
      'Yadgir',
      'Vijayanagara',
    ],
  },
];

export const STATE_NAMES: string[] = STATES.map((s) => s.name);

export function getState(name: string): StateInfo | undefined {
  return STATES.find((s) => s.name === name);
}

export function districtsOf(stateName: string): string[] {
  return getState(stateName)?.districts ?? [];
}

/** Lowercase, strip punctuation, collapse whitespace. */
export function key(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Common spellings, older names and typos seen in scraped Excel sheets.
 * Values must match the canonical district name above.
 */
const ALIASES: Record<string, Record<string, string>> = {
  Maharashtra: {
    ahmadnagar: 'Ahmednagar',
    ahmednagar: 'Ahmednagar',
    sambhajinagar: 'Aurangabad',
    'chhatrapati sambhajinagar': 'Aurangabad',
    'chatrapati sambhajinagar': 'Aurangabad',
    aurangabad: 'Aurangabad',
    dharashiv: 'Osmanabad',
    osmanabad: 'Osmanabad',
    usmanabad: 'Osmanabad',
    mumbai: 'Mumbai City',
    bombay: 'Mumbai City',
    'mumbai city': 'Mumbai City',
    'mumbai subarban': 'Mumbai Suburban',
    'mumbai suburban': 'Mumbai Suburban',
    'mumbai suburb': 'Mumbai Suburban',
    subarban: 'Mumbai Suburban',
    suburban: 'Mumbai Suburban',
    nasik: 'Nashik',
    nashik: 'Nashik',
    sholapur: 'Solapur',
    solapur: 'Solapur',
    gondiya: 'Gondia',
    buldana: 'Buldhana',
    dhulia: 'Dhule',
    yeotmal: 'Yavatmal',
    yavatmal: 'Yavatmal',
    bid: 'Beed',
    beed: 'Beed',
    raigarh: 'Raigad',
    raigad: 'Raigad',
    thane: 'Thane',
    palghar: 'Palghar',
  },
  Goa: {
    'north goa': 'North Goa',
    'north': 'North Goa',
    panaji: 'North Goa',
    panjim: 'North Goa',
    'south goa': 'South Goa',
    'south': 'South Goa',
    margao: 'South Goa',
  },
  Karnataka: {
    bangalore: 'Bengaluru Urban',
    'bangalore urban': 'Bengaluru Urban',
    bengaluru: 'Bengaluru Urban',
    'bengaluru urban': 'Bengaluru Urban',
    'bangalore rural': 'Bengaluru Rural',
    'bengaluru rural': 'Bengaluru Rural',
    belgaum: 'Belagavi',
    belagavi: 'Belagavi',
    bellary: 'Ballari',
    ballari: 'Ballari',
    bijapur: 'Vijayapura',
    vijayapura: 'Vijayapura',
    gulbarga: 'Kalaburagi',
    kalaburagi: 'Kalaburagi',
    shimoga: 'Shivamogga',
    shivamogga: 'Shivamogga',
    tumkur: 'Tumakuru',
    tumakuru: 'Tumakuru',
    mysore: 'Mysuru',
    mysuru: 'Mysuru',
    mangalore: 'Dakshina Kannada',
    'dakshina kannada': 'Dakshina Kannada',
    'south canara': 'Dakshina Kannada',
    hubli: 'Dharwad',
    hubballi: 'Dharwad',
    dharwad: 'Dharwad',
    'north canara': 'Uttara Kannada',
    karwar: 'Uttara Kannada',
    'uttara kannada': 'Uttara Kannada',
    coorg: 'Kodagu',
    kodagu: 'Kodagu',
    chikmagalur: 'Chikkamagaluru',
    chikkamagaluru: 'Chikkamagaluru',
    chikballapur: 'Chikkaballapur',
    chikkaballapur: 'Chikkaballapur',
    davangere: 'Davanagere',
    davanagere: 'Davanagere',
    yadgiri: 'Yadgir',
    yadgir: 'Yadgir',
    vijayanagar: 'Vijayanagara',
    vijayanagara: 'Vijayanagara',
    ramanagar: 'Ramanagara',
    ramanagara: 'Ramanagara',
    bagalkote: 'Bagalkot',
    bagalkot: 'Bagalkot',
  },
};

const DISTRICT_INDEX: Record<string, Record<string, string>> = {};

for (const state of STATES) {
  const index: Record<string, string> = {};
  for (const district of state.districts) {
    index[key(district)] = district;
  }
  Object.assign(index, ALIASES[state.name] ?? {});
  DISTRICT_INDEX[state.name] = index;
}

export function findState(input: string): StateInfo | undefined {
  const k = key(input);
  if (!k) return undefined;
  return STATES.find((s) => key(s.name) === k || key(s.code) === k);
}

export function findDistrict(state: StateInfo, input: string): string | undefined {
  const k = key(input);
  if (!k) return undefined;
  return DISTRICT_INDEX[state.name]?.[k];
}

export const ALL_STATES_LABEL = 'All states';
export const ALL_DISTRICTS_LABEL = 'All districts';

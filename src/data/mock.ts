import type {
  Campaign,
  Contact,
  Conversation,
  DeliveryStatus,
  OptInStatus,
  Source,
  Template,
  TrendPoint,
} from '../types';
import { STATES } from './regions';
import { hashString, mulberry32, pick } from '../lib/rng';

const SHOP_PREFIX = [
  'Shree', 'Balaji', 'Sai', 'New', 'Royal', 'Galaxy', 'Star', 'Om', 'Krishna',
  'Ganesh', 'Patil', 'Khan', 'National', 'Global', 'Smart', 'Digital', 'Unique',
  'Maa', 'Vishal', 'Anand', 'Sagar', 'Deep', 'Metro', 'Super', 'Ideal', 'Modern',
  'Lucky', 'Prime', 'City', 'Siddhi', 'Ashirwad', 'Bharat', 'Prince', 'Sunrise',
];

const SHOP_SUFFIX = [
  'Mobile World', 'Telecom', 'Mobile Point', 'Cell Point', 'Mobile Mart',
  'Accessories', 'Mobile Shop', 'Communications', 'Mobile Hub', 'Enterprises',
  'Traders', 'Electronics', 'Digital Store', 'Mobile Corner', 'Communication',
  'Mobile Gallery', 'Cell World', 'Mobile Zone',
];

const SOURCES: Source[] = ['scraped', 'excel', 'qr', 'website', 'walk_in', 'ads'];
const SOURCE_WEIGHTS = [0.46, 0.24, 0.1, 0.07, 0.08, 0.05];

function weightedSource(rng: () => number): Source {
  const r = rng();
  let acc = 0;
  for (let i = 0; i < SOURCES.length; i++) {
    acc += SOURCE_WEIGHTS[i];
    if (r <= acc) return SOURCES[i];
  }
  return 'excel';
}

function makePhone(rng: () => number, used: Set<string>): string {
  const first = ['9', '8', '7', '6'][Math.floor(rng() * 4)];
  for (let attempt = 0; attempt < 80; attempt++) {
    let rest = '';
    for (let i = 0; i < 9; i++) rest += Math.floor(rng() * 10);
    const phone = `91${first}${rest}`;
    if (!used.has(phone)) {
      used.add(phone);
      return phone;
    }
  }
  const fallback = `9${String(used.size).padStart(9, '0')}`;
  used.add(fallback);
  return `91${fallback}`;
}

export function buildSeedContacts(): Contact[] {
  const used = new Set<string>();
  const contacts: Contact[] = [];
  let index = 0;

  for (const state of STATES) {
    for (const district of state.districts) {
      const rng = mulberry32(hashString(`${state.name}|${district}|v3`));
      const size = Math.round(5 + rng() * 11);
      const optInRate = 0.34 + rng() * 0.34;
      const reading = 0.52 + rng() * 0.3;
      const replying = 0.06 + rng() * 0.1;

      for (let i = 0; i < size; i++) {
        const roll = rng();
        const optIn: OptInStatus =
          roll < optInRate ? 'opted_in' : roll < optInRate + 0.004 ? 'opted_out' : 'unknown';

        let lastStatus: DeliveryStatus = 'none';
        if (optIn === 'opted_in') {
          const s = rng();
          if (s < 0.035) lastStatus = 'failed';
          else if (s < 0.11) lastStatus = 'sent';
          else if (s < 0.11 + (1 - reading) * 0.55) lastStatus = 'delivered';
          else if (s < 0.985 - replying) lastStatus = 'read';
          else lastStatus = 'replied';
        }

        const daysAgo = rng() * 22;
        contacts.push({
          id: `seed_${index++}`,
          shopName: `${pick(SHOP_PREFIX, rng)} ${pick(SHOP_SUFFIX, rng)}`,
          phone: makePhone(rng, used),
          state: state.name,
          district,
          optIn,
          lastStatus,
          source: weightedSource(rng),
          updatedAt: new Date(Date.now() - daysAgo * 86400000).toISOString(),
        });
      }
    }
  }

  return contacts;
}

const day = 86400000;
const ago = (days: number) => new Date(Date.now() - days * day).toISOString();

const COST_PER_MESSAGE = 0.8631 * 1.18;

export const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: 'camp_1001',
    name: 'December Wholesale Rate List',
    template: 'Wholesale Rate List',
    state: 'Maharashtra',
    districts: ['Solapur', 'Pune', 'Ahmednagar', 'Kolhapur'],
    status: 'completed',
    createdAt: ago(6),
    audience: 412,
    sent: 412,
    delivered: 384,
    read: 241,
    replied: 52,
    failed: 28,
    cost: 412 * COST_PER_MESSAGE,
  },
  {
    id: 'camp_1002',
    name: 'TWS Earbuds – New Arrival',
    template: 'New Arrival – TWS Earbuds',
    state: 'Maharashtra',
    districts: ['Mumbai Suburban', 'Mumbai City', 'Thane', 'Palghar'],
    status: 'completed',
    createdAt: ago(9),
    audience: 268,
    sent: 268,
    delivered: 251,
    read: 150,
    replied: 31,
    failed: 17,
    cost: 268 * COST_PER_MESSAGE,
  },
  {
    id: 'camp_1003',
    name: 'Goa Retailer Meet Invite',
    template: 'Retailer Meet Invite',
    state: 'Goa',
    districts: ['North Goa', 'South Goa'],
    status: 'sending',
    createdAt: ago(1),
    audience: 180,
    sent: 96,
    delivered: 91,
    read: 54,
    replied: 11,
    failed: 5,
    cost: 96 * COST_PER_MESSAGE,
  },
  {
    id: 'camp_1004',
    name: 'Bengaluru Stock Clearance',
    template: 'Stock Clearance Offer',
    state: 'Karnataka',
    districts: ['Bengaluru Urban', 'Bengaluru Rural', 'Mysuru', 'Dharwad'],
    status: 'completed',
    createdAt: ago(13),
    audience: 540,
    sent: 540,
    delivered: 505,
    read: 322,
    replied: 63,
    failed: 35,
    cost: 540 * COST_PER_MESSAGE,
  },
  {
    id: 'camp_1005',
    name: 'Nagpur & Wardha Follow-up',
    template: 'Wholesale Rate List',
    state: 'Maharashtra',
    districts: ['Nagpur', 'Wardha'],
    status: 'scheduled',
    createdAt: new Date(Date.now() + day).toISOString(),
    audience: 220,
    sent: 0,
    delivered: 0,
    read: 0,
    replied: 0,
    failed: 0,
    cost: 0,
  },
];

export const SEED_TREND: TrendPoint[] = (() => {
  const rng = mulberry32(20261216);
  const points: TrendPoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const sent = Math.round(150 + rng() * 280);
    const delivered = Math.round(sent * (0.9 + rng() * 0.06));
    const read = Math.round(delivered * (0.54 + rng() * 0.16));
    const replied = Math.round(delivered * (0.07 + rng() * 0.08));
    points.push({
      date: new Date(Date.now() - i * day).toISOString(),
      sent,
      delivered,
      read,
      replied,
    });
  }
  return points;
})();

export const TEMPLATES: Template[] = [
  {
    id: 'wholesale_rates',
    name: 'Wholesale Rate List',
    category: 'Marketing',
    header: 'Fresh wholesale rates · Mobile accessories',
    body:
      'Hi {{1}}, this week’s wholesale rate list is ready. Minimum order 10 units, dispatch within 24 hours across Maharashtra. Reply PRICE for the full PDF. Reply STOP to opt out.',
    footer: 'Shree Mobile Distributors',
    cta: 'View rate list',
    variables: ['Shop name'],
  },
  {
    id: 'new_arrival',
    name: 'New Arrival – TWS Earbuds',
    category: 'Marketing',
    header: 'New arrival · TWS earbuds',
    body:
      'Hi {{1}}, our new TWS earbuds range just landed with 6-month warranty. Dealer price starts at ₹399/piece for a pack of 10. Reply ORDER to reserve stock. Reply STOP to opt out.',
    footer: 'Shree Mobile Distributors',
    cta: 'Reserve stock',
    variables: ['Shop name'],
  },
  {
    id: 'retailer_meet',
    name: 'Retailer Meet Invite',
    category: 'Marketing',
    header: 'Retailer meet · Solapur',
    body:
      'Hi {{1}}, you are invited to our retailer meet on Saturday at Hotel Pratham, Solapur. New product demos, festive schemes and on-spot booking discounts. Reply YES to confirm your seat. Reply STOP to opt out.',
    footer: 'Shree Mobile Distributors',
    cta: 'Confirm seat',
    variables: ['Shop name'],
  },
  {
    id: 'stock_clearance',
    name: 'Stock Clearance Offer',
    category: 'Marketing',
    header: 'Limited stock · clearance prices',
    body:
      'Hi {{1}}, clearance on 42 accessory SKUs — covers, chargers, cables and power banks. Flat 22% off on 50+ pieces till Friday. Reply STOCK for the list. Reply STOP to opt out.',
    footer: 'Shree Mobile Distributors',
    cta: 'Get stock list',
    variables: ['Shop name'],
  },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv_1',
    contactName: 'Rajesh Kulkarni',
    shopName: 'Shree Mobile World',
    phone: '919822012345',
    state: 'Maharashtra',
    district: 'Solapur',
    tags: ['Interested', 'Wholesale'],
    unread: 2,
    lastAt: hoursAgo(0.4),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text:
          'Hi Rajesh, this week’s wholesale rate list is ready. Minimum order 10 units, dispatch within 24 hours. Reply PRICE for the full PDF. Reply STOP to opt out.',
        at: hoursAgo(5),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'PRICE',
        at: hoursAgo(4.6),
      },
      {
        id: 'm3',
        direction: 'out',
        text: 'Thanks! Sending the December PDF now. Power banks are ₹285 and TWS start at ₹399.',
        at: hoursAgo(4.4),
        status: 'read',
      },
      {
        id: 'm4',
        direction: 'in',
        text: 'Need 50 power banks for Solapur. What is the best rate?',
        at: hoursAgo(0.5),
      },
      {
        id: 'm5',
        direction: 'in',
        text: 'Also do you deliver to Barshi?',
        at: hoursAgo(0.4),
      },
    ],
  },
  {
    id: 'conv_2',
    contactName: 'Imran Shaikh',
    shopName: 'Galaxy Telecom',
    phone: '919845067812',
    state: 'Maharashtra',
    district: 'Pune',
    tags: ['Interested'],
    unread: 1,
    lastAt: hoursAgo(1.2),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text:
          'Hi Imran, our new TWS earbuds range just landed with a 6-month warranty. Dealer price starts at ₹399/piece for a pack of 10.',
        at: hoursAgo(26),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'What is the warranty process? Replacement directly from you?',
        at: hoursAgo(1.2),
      },
    ],
  },
  {
    id: 'conv_3',
    contactName: 'Vikram Shetty',
    shopName: 'Mangalore Mobile Mart',
    phone: '919886123450',
    state: 'Karnataka',
    district: 'Dakshina Kannada',
    tags: ['Hot lead', 'Bulk order'],
    unread: 0,
    lastAt: hoursAgo(3.5),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text:
          'Hi Vikram, clearance on 42 accessory SKUs — flat 22% off on 50+ pieces till Friday.',
        at: hoursAgo(8),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'Interested in 200 units mixed. Can you share the SKU sheet?',
        at: hoursAgo(4),
      },
      {
        id: 'm3',
        direction: 'out',
        text: 'Sure, sharing the SKU sheet. Freight is free above ₹25,000 for Karnataka.',
        at: hoursAgo(3.6),
        status: 'delivered',
      },
      {
        id: 'm4',
        direction: 'in',
        text: 'Perfect. Send the proforma invoice on this number.',
        at: hoursAgo(3.5),
      },
    ],
  },
  {
    id: 'conv_4',
    contactName: 'Sunita Patil',
    shopName: 'Patil Accessories',
    phone: '919922334455',
    state: 'Maharashtra',
    district: 'Nashik',
    tags: ['Follow up'],
    unread: 0,
    lastAt: hoursAgo(19),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text: 'Hi Sunita, you are invited to our retailer meet on Saturday at Hotel Pratham, Solapur.',
        at: hoursAgo(30),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'I am from Nashik, is there a meet planned here?',
        at: hoursAgo(19),
      },
    ],
  },
  {
    id: 'conv_5',
    contactName: 'Anand Naik',
    shopName: 'Naik Cell Point',
    phone: '919823456789',
    state: 'Goa',
    district: 'North Goa',
    tags: ['Interested'],
    unread: 0,
    lastAt: hoursAgo(31),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text: 'Hi Anand, you are invited to our Goa retailer meet this Saturday.',
        at: hoursAgo(40),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'YES',
        at: hoursAgo(32),
      },
      {
        id: 'm3',
        direction: 'out',
        text: 'Confirmed! Venue: Hotel Mandovi, Panaji, 11 AM.',
        at: hoursAgo(31.5),
        status: 'read',
      },
    ],
  },
  {
    id: 'conv_6',
    contactName: 'Deepak Verma',
    shopName: 'Verma Mobile Shop',
    phone: '919812345678',
    state: 'Maharashtra',
    district: 'Nagpur',
    tags: ['Opted out'],
    unread: 0,
    lastAt: hoursAgo(44),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text: 'Hi Deepak, this week’s wholesale rate list is ready. Reply STOP to opt out.',
        at: hoursAgo(46),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'STOP',
        at: hoursAgo(44),
      },
      {
        id: 'm3',
        direction: 'out',
        text: 'You have been removed from all future broadcasts. Reply START anytime to rejoin.',
        at: hoursAgo(43.9),
        status: 'read',
      },
    ],
  },
  {
    id: 'conv_7',
    contactName: 'Farhan Ali',
    shopName: 'City Mobile Hub',
    phone: '919845112233',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    tags: ['Interested', 'Bengaluru'],
    unread: 3,
    lastAt: hoursAgo(2.1),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text:
          'Hi Farhan, clearance on 42 accessory SKUs — flat 22% off on 50+ pieces till Friday.',
        at: hoursAgo(9),
        status: 'read',
      },
      {
        id: 'm2',
        direction: 'in',
        text: 'Share the list please',
        at: hoursAgo(2.4),
      },
      {
        id: 'm3',
        direction: 'in',
        text: 'And your GST number for the invoice',
        at: hoursAgo(2.2),
      },
      {
        id: 'm4',
        direction: 'in',
        text: 'We can pick up from your Bengaluru godown',
        at: hoursAgo(2.1),
      },
    ],
  },
  {
    id: 'conv_8',
    contactName: 'Pooja Deshmukh',
    shopName: 'Deshmukh Enterprises',
    phone: '919860778899',
    state: 'Maharashtra',
    district: 'Aurangabad',
    tags: ['New'],
    unread: 0,
    lastAt: hoursAgo(52),
    messages: [
      {
        id: 'm1',
        direction: 'out',
        text: 'Hi Pooja, our new TWS earbuds range just landed with a 6-month warranty.',
        at: hoursAgo(56),
        status: 'delivered',
      },
    ],
  },
];

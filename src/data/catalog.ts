/**
 * A trimmed catalogue of Evaara Technology SKUs.
 * Product photography is © Evaara Technology and is used here for the demo console.
 */
export interface Product {
  id: string;
  name: string;
  short: string;
  category: 'Chargers' | 'Cables' | 'Audio' | 'Gaming' | 'Services';
  price: number;
  image: string;
  badge: string;
  blurb: string;
  url: string;
}

export const CATALOG: Product[] = [
  {
    id: 'r36s_console',
    name: 'R36S Retro Handheld Console',
    short: 'R36S Console',
    category: 'Gaming',
    price: 2990,
    image: '/brand/r36s-console.png',
    badge: 'New arrival',
    blurb: '10,000+ preloaded titles, dual joysticks. Moves fast with college buyers.',
    url: 'https://www.evaara-tech.com/product/r36s-retro-handheld-gaming-console',
  },
  {
    id: 'oppo_80w',
    name: 'OPPO 80W SuperVOOC Adapter',
    short: 'OPPO 80W',
    category: 'Chargers',
    price: 1299,
    image: '/brand/oppo-80w.png',
    badge: 'Dealer favourite',
    blurb: 'SuperVOOC fast charging for Reno and Find series. Highest repeat demand.',
    url: 'https://www.evaara-tech.com/?s=oppo&post_type=product',
  },
  {
    id: 'samsung_45w',
    name: 'Samsung 45W Travel Adaptor',
    short: 'Samsung 45W',
    category: 'Chargers',
    price: 999,
    image: '/brand/samsung-45w.png',
    badge: 'Fast mover',
    blurb: 'PD 3.0 travel adaptor for Galaxy S and Tab. Pairs with any 5A cable.',
    url: 'https://www.evaara-tech.com/product/samsung-65w-trio',
  },
  {
    id: 'google_45w',
    name: 'Google 45W USB-C Adapter',
    short: 'Google 45W',
    category: 'Chargers',
    price: 1311,
    image: '/brand/google-45w.png',
    badge: 'Android pick',
    blurb: 'Pixel-ready 45W brick with free C-to-C cable. Steady walk-in demand.',
    url: 'https://www.evaara-tech.com/product/45w-usb-c-adapter-for-google-with-free-c-to-c-cable-for-google',
  },
  {
    id: 'oppo_cable',
    name: 'OPPO 8A Type-C Cable',
    short: 'OPPO 8A Cable',
    category: 'Cables',
    price: 399,
    image: '/brand/oppo-cable.png',
    badge: 'Bundle add-on',
    blurb: '8A rated, 1m braided cable. The easiest add-on at the counter.',
    url: 'https://www.evaara-tech.com/product/oppo-8-ampere-cable',
  },
  {
    id: 'akg_earbuds',
    name: 'Samsung AKG Type-C Earphones',
    short: 'AKG Type-C',
    category: 'Audio',
    price: 1211,
    image: '/brand/akg-earbuds.png',
    badge: 'Audio',
    blurb: 'In-box AKG tuning with USB-C. Attaches to every Samsung charger sale.',
    url: 'https://www.evaara-tech.com/product/samsung-akg-type-c-earphones',
  },
  {
    id: 'apple_20w',
    name: 'Apple 20W USB-C Power Adapter',
    short: 'Apple 20W',
    category: 'Chargers',
    price: 1899,
    image: '/brand/apple-20w.png',
    badge: 'Apple essential',
    blurb: 'The default iPhone brick. Always pair with a warranty-backed invoice.',
    url: 'https://www.evaara-tech.com/product/20w-usb-c-power-adapter-for-apple-2',
  },
  {
    id: 'applecare',
    name: 'AppleCare+ for iPhone 18 Pro Max',
    short: 'AppleCare+',
    category: 'Services',
    price: 23290,
    image: '/brand/applecare.png',
    badge: 'Service plan',
    blurb: 'Theft and loss cover with genuine parts. A high-ticket upsell at booking.',
    url: 'https://www.evaara-tech.com/product/applecare-with-theft-and-loss-for-iphone-18-pro-max',
  },
];

/** Four SKUs surfaced on the overview spotlight. */
export const SPOTLIGHT_IDS = ['r36s_console', 'oppo_80w', 'akg_earbuds', 'applecare'];

export function productById(id?: string | null): Product | undefined {
  if (!id) return undefined;
  return CATALOG.find((product) => product.id === id);
}

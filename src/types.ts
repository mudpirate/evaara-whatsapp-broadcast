export type Page =
  | 'overview'
  | 'contacts'
  | 'campaigns'
  | 'analytics'
  | 'inbox'
  | 'settings';

export type OptInStatus = 'opted_in' | 'unknown' | 'opted_out';

export type DeliveryStatus =
  | 'none'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'replied'
  | 'failed';

export type Source = 'scraped' | 'excel' | 'qr' | 'website' | 'walk_in' | 'ads';

export interface Contact {
  id: string;
  shopName: string;
  /** Stored in the blueprint format: 91XXXXXXXXXX */
  phone: string;
  state: string;
  district: string;
  optIn: OptInStatus;
  lastStatus: DeliveryStatus;
  source: Source;
  updatedAt: string;
}

export type CampaignStatus = 'completed' | 'sending' | 'scheduled' | 'paused';

export interface Campaign {
  id: string;
  name: string;
  template: string;
  state: string;
  districts: string[];
  status: CampaignStatus;
  createdAt: string;
  audience: number;
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
  /** Total Meta spend including GST, in INR */
  cost: number;
  /** Evaara catalogue SKU featured in the template header image */
  productId?: string;
}

export interface Message {
  id: string;
  direction: 'in' | 'out';
  text: string;
  at: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface Conversation {
  id: string;
  contactName: string;
  shopName: string;
  phone: string;
  state: string;
  district: string;
  tags: string[];
  unread: number;
  lastAt: string;
  messages: Message[];
}

export interface TrendPoint {
  date: string;
  sent: number;
  delivered: number;
  read: number;
  replied: number;
}

export interface Template {
  id: string;
  name: string;
  category: 'Marketing' | 'Utility';
  header: string;
  body: string;
  footer: string;
  cta: string;
  variables: string[];
  /** Default product shown in the WhatsApp header image */
  productId?: string;
}

import type { Contact, DeliveryStatus } from '../types';

export interface ScopeStats {
  total: number;
  optedIn: number;
  optedOut: number;
  unknown: number;
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
  notSeen: number;
  deliveryRate: number;
  readRate: number;
  replyRate: number;
  optOutRate: number;
}

const ATTEMPTED: DeliveryStatus[] = ['sent', 'delivered', 'read', 'replied', 'failed'];
const DELIVERED: DeliveryStatus[] = ['delivered', 'read', 'replied'];
const READ: DeliveryStatus[] = ['read', 'replied'];

export function computeStats(contacts: Contact[]): ScopeStats {
  let optedIn = 0;
  let optedOut = 0;
  let unknown = 0;
  let sent = 0;
  let delivered = 0;
  let read = 0;
  let replied = 0;
  let failed = 0;

  for (const contact of contacts) {
    if (contact.optIn === 'opted_in') optedIn++;
    else if (contact.optIn === 'opted_out') optedOut++;
    else unknown++;

    if (ATTEMPTED.includes(contact.lastStatus)) sent++;
    if (DELIVERED.includes(contact.lastStatus)) delivered++;
    if (READ.includes(contact.lastStatus)) read++;
    if (contact.lastStatus === 'replied') replied++;
    if (contact.lastStatus === 'failed') failed++;
  }

  const total = contacts.length;
  return {
    total,
    optedIn,
    optedOut,
    unknown,
    sent,
    delivered,
    read,
    replied,
    failed,
    notSeen: Math.max(delivered - read, 0),
    deliveryRate: sent ? delivered / sent : 0,
    readRate: delivered ? read / delivered : 0,
    replyRate: delivered ? replied / delivered : 0,
    optOutRate: (optedIn + optedOut) ? optedOut / (optedIn + optedOut) : 0,
  };
}

export function groupBy<T, K extends string>(items: T[], keyFn: (item: T) => K): Record<K, T[]> {
  const out = {} as Record<K, T[]>;
  for (const item of items) {
    const key = keyFn(item);
    if (!out[key]) out[key] = [];
    out[key].push(item);
  }
  return out;
}

export function uniqueDistricts(contacts: Contact[]): string[] {
  return Array.from(new Set(contacts.map((c) => c.district))).sort();
}

import type { DeliveryStatus, OptInStatus, CampaignStatus } from '../types';

const OPT_IN: Record<OptInStatus, { label: string; tone: string }> = {
  opted_in: { label: 'Opted in', tone: 'green' },
  unknown: { label: 'Unknown', tone: 'grey' },
  opted_out: { label: 'Opted out', tone: 'red' },
};

const DELIVERY: Record<DeliveryStatus, { label: string; tone: string }> = {
  none: { label: 'Not sent', tone: 'grey' },
  sent: { label: 'Sent', tone: 'blue' },
  delivered: { label: 'Delivered', tone: 'teal' },
  read: { label: 'Read', tone: 'green' },
  replied: { label: 'Replied', tone: 'violet' },
  failed: { label: 'Failed', tone: 'red' },
};

const CAMPAIGN: Record<CampaignStatus, { label: string; tone: string }> = {
  completed: { label: 'Completed', tone: 'green' },
  sending: { label: 'Sending', tone: 'blue' },
  scheduled: { label: 'Scheduled', tone: 'amber' },
  paused: { label: 'Paused', tone: 'red' },
};

export function OptInBadge({ status }: { status: OptInStatus }) {
  const meta = OPT_IN[status];
  return <span className={`badge badge-${meta.tone}`}>{meta.label}</span>;
}

export function DeliveryBadge({ status }: { status: DeliveryStatus }) {
  const meta = DELIVERY[status];
  return (
    <span className={`badge badge-${meta.tone}`}>
      <span className="badge-dot" />
      {meta.label}
    </span>
  );
}

export function CampaignBadge({ status }: { status: CampaignStatus }) {
  const meta = CAMPAIGN[status];
  return (
    <span className={`badge badge-${meta.tone}`}>
      {status === 'sending' && <span className="badge-dot" />}
      {meta.label}
    </span>
  );
}

export const OPT_IN_LABELS = OPT_IN;
export const DELIVERY_LABELS = DELIVERY;
export const CAMPAIGN_LABELS = CAMPAIGN;

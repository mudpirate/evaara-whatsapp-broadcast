import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { CampaignBadge } from '../components/StatusBadge';
import { Icon } from '../components/Icon';
import { productById } from '../data/catalog';
import { formatDate, inr, num, pct } from '../lib/format';
import type { CampaignStatus } from '../types';

interface CampaignsProps {
  onCompose: () => void;
}

export function Campaigns({ onCompose }: CampaignsProps) {
  const { campaigns } = useStore();
  const [filter, setFilter] = useState<'all' | CampaignStatus>('all');

  const sorted = useMemo(
    () =>
      [...campaigns]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .filter((campaign) => (filter === 'all' ? true : campaign.status === filter)),
    [campaigns, filter],
  );

  const totals = useMemo(
    () =>
      campaigns.reduce(
        (acc, campaign) => ({
          sent: acc.sent + campaign.sent,
          delivered: acc.delivered + campaign.delivered,
          read: acc.read + campaign.read,
          replied: acc.replied + campaign.replied,
          failed: acc.failed + campaign.failed,
          cost: acc.cost + campaign.cost,
        }),
        { sent: 0, delivered: 0, read: 0, replied: 0, failed: 0, cost: 0 },
      ),
    [campaigns],
  );

  return (
    <div className="page">
      <div className="campaign-toolbar">
        <div className="segmented compact">
          {(['all', 'completed', 'sending', 'scheduled'] as const).map((option) => (
            <button
              key={option}
              className={filter === option ? 'active' : ''}
              onClick={() => setFilter(option)}
            >
              {option === 'all' ? 'All campaigns' : option.charAt(0).toUpperCase() + option.slice(1)}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={onCompose}>
          <Icon name="plus" size={16} /> New broadcast
        </button>
      </div>

      <div className="metric-strip five">
        <div className="metric">
          <span>Messages attempted</span>
          <strong>{num(totals.sent)}</strong>
          <em className="muted">{pct(totals.sent ? totals.delivered / totals.sent : 0)} delivered</em>
        </div>
        <div className="metric">
          <span>Read</span>
          <strong>{num(totals.read)}</strong>
          <em className="muted">{pct(totals.delivered ? totals.read / totals.delivered : 0, 1)} read rate</em>
        </div>
        <div className="metric">
          <span>Replies</span>
          <strong>{num(totals.replied)}</strong>
          <em className="muted">across all campaigns</em>
        </div>
        <div className="metric">
          <span>Failed</span>
          <strong>{num(totals.failed)}</strong>
          <em className="muted">not charged by Meta</em>
        </div>
        <div className="metric">
          <span>Spend</span>
          <strong>{inr(totals.cost)}</strong>
          <em className="muted">incl. 18% GST</em>
        </div>
      </div>

      <div className="campaign-grid">
        {sorted.map((campaign) => {
          const progress = campaign.audience ? campaign.sent / campaign.audience : 0;
          const product = productById(campaign.productId);
          return (
            <article className="campaign-card" key={campaign.id}>
              <header className="campaign-head">
                {product ? (
                  <span className="campaign-thumb">
                    <img src={product.image} alt={product.name} loading="lazy" />
                  </span>
                ) : (
                  <span className="campaign-icon">
                    <Icon name="megaphone" size={18} />
                  </span>
                )}
                <div className="campaign-id">
                  <h3>{campaign.name}</h3>
                  <p>{campaign.template} · {formatDate(campaign.createdAt)}</p>
                </div>
                <CampaignBadge status={campaign.status} />
              </header>

              <div className="campaign-tags">
                <span className="tag">{campaign.state}</span>
                {campaign.districts.slice(0, 3).map((district) => (
                  <span className="tag tag-muted" key={district}>{district}</span>
                ))}
                {campaign.districts.length > 3 && (
                  <span className="tag tag-muted">+{campaign.districts.length - 3}</span>
                )}
              </div>

              <div className="campaign-progress">
                <div className="progress-head">
                  <span>{campaign.status === 'scheduled' ? 'Audience ready' : 'Delivery progress'}</span>
                  <strong>{num(campaign.sent)} / {num(campaign.audience)}</strong>
                </div>
                <div className="meter">
                  <span style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
              </div>

              <div className="campaign-metrics">
                <div>
                  <span>Delivered</span>
                  <strong>{num(campaign.delivered)}</strong>
                  <em>{campaign.sent ? pct(campaign.delivered / campaign.sent) : '—'}</em>
                </div>
                <div>
                  <span>Read</span>
                  <strong>{num(campaign.read)}</strong>
                  <em>{campaign.delivered ? pct(campaign.read / campaign.delivered) : '—'}</em>
                </div>
                <div>
                  <span>Replied</span>
                  <strong>{num(campaign.replied)}</strong>
                  <em>{campaign.delivered ? pct(campaign.replied / campaign.delivered) : '—'}</em>
                </div>
                <div>
                  <span>Failed</span>
                  <strong>{num(campaign.failed)}</strong>
                  <em>{campaign.sent ? pct(campaign.failed / campaign.sent) : '—'}</em>
                </div>
              </div>

              <footer className="campaign-foot">
                <span className="muted small">
                  {num(campaign.audience)} opted-in recipients · {campaign.districts.length} districts
                </span>
                <strong>{campaign.cost ? inr(campaign.cost) : 'Not charged yet'}</strong>
              </footer>
            </article>
          );
        })}
      </div>

      {!sorted.length && (
        <div className="empty-state">
          <Icon name="megaphone" size={26} />
          <strong>No campaigns in this view</strong>
          <p>Create a broadcast to a district, or switch the filter.</p>
          <button className="btn btn-primary" onClick={onCompose}>
            <Icon name="plus" size={16} /> New broadcast
          </button>
        </div>
      )}

      <p className="page-note">
        <Icon name="clock" size={14} /> Sends are paced below Meta’s 80 messages/second default and
        stop automatically if opt-outs cross your threshold.
      </p>
    </div>
  );
}

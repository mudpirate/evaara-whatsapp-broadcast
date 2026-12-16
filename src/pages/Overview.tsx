import { useMemo } from 'react';
import { useStore } from '../store';
import { Card } from '../components/Card';
import { StatCard } from '../components/StatCard';
import { Icon } from '../components/Icon';
import { Funnel, Donut, TrendChart } from '../components/charts';
import { CampaignBadge } from '../components/StatusBadge';
import { SEED_TREND } from '../data/mock';
import { STATES } from '../data/regions';
import { BRAND } from '../data/brand';
import { CATALOG, SPOTLIGHT_IDS, productById } from '../data/catalog';
import { computeStats } from '../lib/stats';
import { formatDate, inr, num, pct } from '../lib/format';

interface OverviewProps {
  onOpenDistricts: (state: string) => void;
  onCompose: (preset: { state: string; districts: string[]; productId?: string } | null) => void;
  onUpload: () => void;
}

export function Overview({ onOpenDistricts, onCompose, onUpload }: OverviewProps) {
  const { contacts, campaigns, scope, setPage } = useStore();
  const inScope = contacts.filter((contact) => {
    if (scope.state !== 'all' && contact.state !== scope.state) return false;
    if (scope.district !== 'all' && contact.district !== scope.district) return false;
    return true;
  });
  const stats = useMemo(() => computeStats(inScope), [inScope]);

  const scopeLabel =
    scope.state === 'all'
      ? 'All states'
      : scope.district === 'all'
        ? scope.state
        : `${scope.state} · ${scope.district}`;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stateCards = STATES.map((state) => {
    const stateContacts = contacts.filter((contact) => contact.state === state.name);
    const stateStats = computeStats(stateContacts);
    return { ...state, stats: stateStats };
  });

  const recent = [...campaigns]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const spotlight = SPOTLIGHT_IDS.map((id) => CATALOG.find((product) => product.id === id)).filter(
    (product): product is (typeof CATALOG)[number] => Boolean(product),
  );

  const promote = (productId: string) =>
    onCompose({
      state: scope.state !== 'all' ? scope.state : 'Maharashtra',
      districts: scope.district !== 'all' ? [scope.district] : [],
      productId,
    });

  const funnelSteps = [
    { label: 'Attempted', value: stats.sent, pct: 1, tone: 'muted' },
    {
      label: 'Delivered',
      value: stats.delivered,
      pct: stats.sent ? stats.delivered / stats.sent : 0,
      tone: 'teal',
    },
    {
      label: 'Read',
      value: stats.read,
      pct: stats.sent ? stats.read / stats.sent : 0,
      tone: 'green',
    },
    {
      label: 'Replied',
      value: stats.replied,
      pct: stats.sent ? stats.replied / stats.sent : 0,
      tone: 'violet',
    },
  ];

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <span className="hero-kicker">
            <Icon name="sparkle" size={14} /> Evaara dealer network
          </span>
          <h2>{greeting}, Nom.</h2>
          <p>
            {num(stats.optedIn)} opted-in shops across{' '}
            {scopeLabel === 'All states' ? 'Maharashtra, Goa and Karnataka' : scopeLabel}.
            {stats.notSeen > 0
              ? ` ${num(stats.notSeen)} delivered messages are still unread — a good pool for a gentle follow-up.`
              : ' Every delivered message has been opened. Time for the next drop.'}
          </p>
          <div className="hero-badges">
            <span className="hero-brand">{BRAND.tagline}</span>
            <span className="hero-scope">
              <Icon name="target" size={13} /> {scopeLabel}
            </span>
          </div>
        </div>

        <div className="hero-side">
          <div className="hero-art" aria-hidden="true">
            <span className="hero-art-glow" />
            <img className="hero-art-main" src="/brand/oppo-80w.png" alt="" />
            <img className="hero-art-side" src="/brand/r36s-console.png" alt="" />
            <span className="hero-art-tag">Dealer catalogue · 2026</span>
          </div>
          <div className="hero-actions">
            <button className="btn btn-ghost" onClick={onUpload}>
              <Icon name="upload" size={16} /> Upload Excel sheet
            </button>
            <button className="btn btn-primary" onClick={() => onCompose(null)}>
              <Icon name="send" size={16} /> Create broadcast
            </button>
          </div>
        </div>
      </section>

      <div className="kpi-grid">
        <StatCard
          label="Contacts in scope"
          value={num(stats.total)}
          hint={`${num(stats.optedIn)} opted in · ${num(stats.unknown)} unknown`}
          icon="users"
          spark={[18, 22, 20, 27, 25, 31, 29, 34]}
          delta="+12.4%"
        />
        <StatCard
          label="Delivered"
          value={num(stats.delivered)}
          hint={`${pct(stats.deliveryRate)} delivery rate · ${num(stats.failed)} failed`}
          icon="check"
          tone="teal"
          spark={[12, 16, 15, 19, 18, 23, 22, 26]}
          delta="+8.1%"
        />
        <StatCard
          label="Read rate"
          value={pct(stats.readRate, 1)}
          hint={`${num(stats.read)} of ${num(stats.delivered)} delivered`}
          icon="eye"
          tone="green"
          spark={[52, 57, 55, 61, 58, 63, 62, 66]}
          delta="+4.2%"
        />
        <StatCard
          label="Replies"
          value={num(stats.replied)}
          hint={`${pct(stats.replyRate, 1)} reply rate · ${num(stats.optedOut)} opt-outs`}
          icon="reply"
          tone="violet"
          spark={[8, 10, 9, 13, 12, 14, 13, 17]}
          delta="+21%"
          deltaTone="up"
        />
      </div>

      <div className="section-head">
        <div>
          <h2>Promote from the Evaara catalogue</h2>
          <p>Genuine stock, dealer pricing and warranty-backed invoices — start a broadcast in one click.</p>
        </div>
        <a className="link-btn" href={BRAND.site} target="_blank" rel="noreferrer">
          Browse store <Icon name="arrowUpRight" size={14} />
        </a>
      </div>

      <div className="catalog-grid">
        {spotlight.map((product) => (
          <article className="catalog-card" key={product.id}>
            <div className="catalog-img">
              <img src={product.image} alt={product.name} loading="lazy" />
              <span className="catalog-badge">{product.badge}</span>
            </div>
            <div className="catalog-meta">
              <span className="catalog-cat">{product.category}</span>
              <h3>{product.name}</h3>
              <p>{product.blurb}</p>
            </div>
            <div className="catalog-foot">
              <span className="catalog-price">
                <strong>{inr(product.price)}</strong>
                <em>dealer price</em>
              </span>
              <button className="btn btn-primary btn-sm" onClick={() => promote(product.id)}>
                <Icon name="send" size={14} /> Promote
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="dash-grid">
        <Card
          className="span-7"
          title="Broadcast funnel"
          subtitle="Attempted → delivered → read → replied for the current scope."
        >
          <Funnel steps={funnelSteps} />
          <p className="card-note">
            Read counts are a lower bound — recipients can switch read receipts off.
          </p>
        </Card>

        <Card
          className="span-5"
          title="Delivery breakdown"
          subtitle={`${num(stats.sent)} messages attempted in this scope.`}
        >
          <Donut
            centerValue={num(stats.sent)}
            centerLabel="attempted"
            segments={[
              { label: 'Replied', value: stats.replied, color: '#04467f' },
              { label: 'Read only', value: Math.max(stats.read - stats.replied, 0), color: '#046bd2' },
              {
                label: 'Delivered',
                value: Math.max(stats.delivered - stats.read, 0),
                color: '#6aa9ea',
              },
              {
                label: 'Sent only',
                value: Math.max(stats.sent - stats.delivered - stats.failed, 0),
                color: '#d3e4f7',
              },
              { label: 'Failed', value: stats.failed, color: '#d98a7f' },
            ]}
          />
        </Card>
      </div>

      <div className="dash-grid">
        <Card
          className="span-8"
          title="Delivery & read trend"
          subtitle="Last 14 days · demo data"
          action={
            <button className="link-btn" onClick={() => setPage('analytics')}>
              Open analytics <Icon name="arrowRight" size={14} />
            </button>
          }
        >
          <TrendChart data={SEED_TREND} />
        </Card>

        <Card className="span-4" title="Quality & limits">
          <div className="quality-panel">
            <div className="quality-score">
              <span className="quality-ring">Green</span>
              <div>
                <strong>Quality rating</strong>
                <span>Healthy for marketing sends</span>
              </div>
            </div>

            <div className="limit-block">
              <div className="limit-head">
                <span>Messaging limit · 24h</span>
                <strong>1,640 / 2,000</strong>
              </div>
              <div className="meter"><span style={{ width: '82%' }} /></div>
              <p>360 recipients left today. Next tier unlocks at 10,000.</p>
            </div>

            <div className="quality-rows">
              <div>
                <span>Opt-out rate</span>
                <strong className={stats.optOutRate > 0.02 ? 'text-danger' : ''}>
                  {pct(stats.optOutRate, 1)}
                </strong>
              </div>
              <div>
                <span>Failed sends</span>
                <strong>{num(stats.failed)}</strong>
              </div>
              <div>
                <span>Unknown consent</span>
                <strong>{num(stats.unknown)}</strong>
              </div>
            </div>

            <div className="alert alert-soft">
              <Icon name="shield" size={16} />
              Only opted-in contacts are included in every send. The server applies this filter,
              not the browser.
            </div>
          </div>
        </Card>
      </div>

      <div className="section-head">
        <div>
          <h2>State coverage</h2>
          <p>Click a state to see all districts, counts and opt-in health.</p>
        </div>
        <span className="chip chip-grey">3 states · 69 districts</span>
      </div>

      <div className="state-grid">
        {stateCards.map((state) => {
          const optInShare = state.stats.total ? state.stats.optedIn / state.stats.total : 0;
          return (
            <button
              key={state.name}
              className="state-card"
              onClick={() => onOpenDistricts(state.name)}
            >
              <div className="state-top">
                <span className="state-code">{state.code}</span>
                <span className="state-open"><Icon name="arrowRight" size={16} /></span>
              </div>
              <h3>{state.name}</h3>
              <p>{state.districts.length} districts · {num(state.stats.total)} shops</p>
              <div className="state-metrics">
                <div>
                  <strong>{num(state.stats.optedIn)}</strong>
                  <span>opted in</span>
                </div>
                <div>
                  <strong>{num(state.stats.delivered)}</strong>
                  <span>delivered</span>
                </div>
                <div>
                  <strong>{num(state.stats.replied)}</strong>
                  <span>replied</span>
                </div>
              </div>
              <div className="state-meter">
                <span style={{ width: `${Math.round(optInShare * 100)}%` }} />
              </div>
              <span className="state-foot">{pct(optInShare)} of contacts opted in</span>
            </button>
          );
        })}
      </div>

      <Card
        title="Recent broadcasts"
        subtitle="Latest campaigns across every district."
        padded={false}
        action={
          <button className="link-btn" onClick={() => setPage('campaigns')}>
            View all <Icon name="arrowRight" size={14} />
          </button>
        }
      >
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Audience</th>
                <th>Sent</th>
                <th>Delivered</th>
                <th>Read</th>
                <th>Replied</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((campaign) => (
                <tr key={campaign.id}>
                  <td>
                    <span className="cell-media">
                      {productById(campaign.productId) ? (
                        <img
                          className="row-thumb"
                          src={productById(campaign.productId)?.image}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <span className="row-thumb row-thumb-empty">
                          <Icon name="megaphone" size={15} />
                        </span>
                      )}
                      <span className="cell-stack">
                        <strong>{campaign.name}</strong>
                        <span>{campaign.template}</span>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className="cell-stack">
                      <strong>{campaign.state}</strong>
                      <span>{campaign.districts.length} districts</span>
                    </span>
                  </td>
                  <td className="mono">{num(campaign.sent)}</td>
                  <td className="mono">
                    {num(campaign.delivered)}
                    <span className="cell-sub">
                      {campaign.sent ? pct(campaign.delivered / campaign.sent) : '—'}
                    </span>
                  </td>
                  <td className="mono">{num(campaign.read)}</td>
                  <td className="mono">{num(campaign.replied)}</td>
                  <td><CampaignBadge status={campaign.status} /></td>
                  <td className="muted">{formatDate(campaign.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

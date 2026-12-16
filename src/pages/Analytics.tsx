import { useMemo } from 'react';
import { useStore } from '../store';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { TrendChart, Donut, BarList } from '../components/charts';
import { SEED_TREND } from '../data/mock';
import { computeStats } from '../lib/stats';
import { downloadText, toCsv } from '../lib/download';
import { num, pct } from '../lib/format';
import type { Contact } from '../types';

export function Analytics() {
  const { scopedContacts, scope } = useStore();
  const stats = useMemo(() => computeStats(scopedContacts), [scopedContacts]);

  const rows = useMemo(() => {
    const groups = new Map<string, Contact[]>();
    for (const contact of scopedContacts) {
      const key =
        scope.state === 'all'
          ? `${contact.state}||${contact.district}`
          : contact.district;
      const list = groups.get(key);
      if (list) list.push(contact);
      else groups.set(key, [contact]);
    }

    return Array.from(groups.entries())
      .map(([key, list]) => {
        const parts = key.split('||');
        const district = parts.length > 1 ? parts[1] : parts[0];
        const state = list[0]?.state ?? '';
        const rowStats = computeStats(list);
        return { district, state, ...rowStats };
      })
      .sort((a, b) => b.readRate - a.readRate);
  }, [scopedContacts, scope.state]);

  const leaderboard = [...rows]
    .filter((row) => row.sent >= 4)
    .sort((a, b) => b.readRate - a.readRate)
    .slice(0, 6)
    .map((row) => ({
      label: row.district,
      meta: `${num(row.read)} read of ${num(row.delivered)} delivered · ${row.state}`,
      value: row.readRate,
      display: pct(row.readRate, 0),
      tone: row.readRate > 0.7 ? 'green' : row.readRate > 0.5 ? 'teal' : 'amber',
    }));

  const exportAnalytics = () => {
    const header = [
      'District', 'State', 'Contacts', 'Opted in', 'Attempted', 'Delivered',
      'Read', 'Replied', 'Failed', 'Read rate', 'Reply rate',
    ];
    const body = rows.map((row) => [
      row.district, row.state, row.total, row.optedIn, row.sent, row.delivered,
      row.read, row.replied, row.failed,
      `${(row.readRate * 100).toFixed(1)}%`, `${(row.replyRate * 100).toFixed(1)}%`,
    ]);
    downloadText('district-analytics.csv', toCsv([header, ...body]));
  };

  return (
    <div className="page">
      <div className="analytics-strip">
        <div className="analytics-scope">
          <span className="chip chip-green">
            <span className="pulse-dot" />
            {scope.state === 'all' ? 'All states' : scope.district === 'all' ? scope.state : `${scope.state} · ${scope.district}`}
          </span>
          <span className="muted small">Dummy analytics · swap with webhook events later</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={exportAnalytics}>
          <Icon name="download" size={15} /> Export report
        </button>
      </div>

      <div className="metric-strip">
        <div className="metric">
          <span>Attempted</span>
          <strong>{num(stats.sent)}</strong>
          <em className="muted">messages</em>
        </div>
        <div className="metric">
          <span>Delivered</span>
          <strong>{num(stats.delivered)}</strong>
          <em className="muted">{pct(stats.deliveryRate)} of attempted</em>
        </div>
        <div className="metric">
          <span>Read</span>
          <strong>{num(stats.read)}</strong>
          <em className="muted">{pct(stats.readRate, 1)} of delivered</em>
        </div>
        <div className="metric">
          <span>Replied</span>
          <strong>{num(stats.replied)}</strong>
          <em className="muted">{pct(stats.replyRate, 1)} of delivered</em>
        </div>
        <div className="metric">
          <span>Not seen</span>
          <strong>{num(stats.notSeen)}</strong>
          <em className="muted">delivered, unread</em>
        </div>
        <div className="metric">
          <span>Opt-outs</span>
          <strong>{num(stats.optedOut)}</strong>
          <em className={stats.optOutRate > 0.02 ? 'text-danger' : 'muted'}>
            {pct(stats.optOutRate, 1)} of base
          </em>
        </div>
      </div>

      <Card
        title="Sent vs read"
        subtitle="Workspace-wide demo series · district totals in the table below."
        action={<span className="badge badge-grey">Demo data</span>}
      >
        <TrendChart data={SEED_TREND} />
      </Card>

      <div className="dash-grid">
        <Card className="span-5" title="Message outcomes" subtitle="Current scope, contact-level latest status.">
          <Donut
            centerValue={num(stats.sent)}
            centerLabel="attempted"
            segments={[
              { label: 'Replied', value: stats.replied, color: '#04467f' },
              { label: 'Read only', value: Math.max(stats.read - stats.replied, 0), color: '#046bd2' },
              { label: 'Delivered', value: Math.max(stats.delivered - stats.read, 0), color: '#6aa9ea' },
              { label: 'Sent only', value: Math.max(stats.sent - stats.delivered - stats.failed, 0), color: '#d3e4f7' },
              { label: 'Failed', value: stats.failed, color: '#d98a7f' },
            ]}
          />
        </Card>

        <Card
          className="span-7"
          title="District leaderboard"
          subtitle="Highest read rates (minimum 4 delivered messages)."
        >
          {leaderboard.length ? (
            <BarList items={leaderboard} />
          ) : (
            <p className="empty-note">
              Not enough delivered messages in this scope yet. Send a pilot to unlock the
              leaderboard.
            </p>
          )}
        </Card>
      </div>

      <Card
        title="District performance"
        subtitle="Every district in the selected scope, sorted by read rate."
        padded={false}
        action={
          <button className="link-btn" onClick={exportAnalytics}>
            <Icon name="download" size={14} /> CSV
          </button>
        }
      >
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>District</th>
                <th>Contacts</th>
                <th>Opted in</th>
                <th>Sent</th>
                <th>Read</th>
                <th>Replied</th>
                <th>Read rate</th>
                <th>Reply rate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.state}-${row.district}`}>
                  <td>
                    <span className="cell-stack">
                      <strong>{row.district}</strong>
                      <span>{row.state}</span>
                    </span>
                  </td>
                  <td className="mono">{num(row.total)}</td>
                  <td className="mono">{num(row.optedIn)}</td>
                  <td className="mono">{num(row.sent)}</td>
                  <td className="mono">{num(row.read)}</td>
                  <td className="mono">{num(row.replied)}</td>
                  <td>
                    <div className="rate-cell">
                      <span className="rate-bar">
                        <i style={{ width: `${Math.round(row.readRate * 100)}%` }} />
                      </span>
                      <em>{pct(row.readRate)}</em>
                    </div>
                  </td>
                  <td>
                    <div className="rate-cell">
                      <span className="rate-bar tone-violet">
                        <i style={{ width: `${Math.round(row.replyRate * 100)}%` }} />
                      </span>
                      <em>{pct(row.replyRate)}</em>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="page-note">
        <Icon name="alert" size={14} /> Read receipts can be disabled by recipients, so read counts
        are a lower bound. Failed sends are not charged by Meta.
      </p>
    </div>
  );
}

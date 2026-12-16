import { useStore } from '../store';
import { STATES } from '../data/regions';
import { BRAND } from '../data/brand';
import { num } from '../lib/format';
import { Icon } from './Icon';

const PAGE_META: Record<string, { title: string; sub: string }> = {
  overview: {
    title: 'Overview',
    sub: 'District-level broadcast performance at a glance.',
  },
  contacts: {
    title: 'Contacts',
    sub: 'Upload Excel sheets, clean numbers and manage consent.',
  },
  campaigns: {
    title: 'Campaigns',
    sub: 'Approved templates, audiences and delivery progress.',
  },
  analytics: {
    title: 'Analytics',
    sub: 'Delivered, read, replied and dropped — by state and district.',
  },
  inbox: {
    title: 'Inbox',
    sub: 'Reply to shops that responded to your broadcast.',
  },
  settings: {
    title: 'Settings',
    sub: 'Meta Cloud API, sender number and compliance guardrails.',
  },
};

interface TopbarProps {
  onUpload: () => void;
  onCompose: () => void;
}

export function Topbar({ onUpload, onCompose }: TopbarProps) {
  const { page, scope, setState, setDistrict, scopedContacts, setPage } = useStore();
  const meta = PAGE_META[page];
  const showFilters = page !== 'settings' && page !== 'inbox';

  return (
    <div className="topbar-wrap">
      <header className="topbar">
        <div className="topbar-title">
          <p className="eyebrow">
            Workspace <span>/</span> {meta.title}
          </p>
          <h1>{meta.title}</h1>
          <p className="topbar-sub">{meta.sub}</p>
        </div>
        <div className="topbar-meta">
          <a className="site-link" href={BRAND.site} target="_blank" rel="noreferrer">
            <Icon name="globe" size={14} />
            <span>{BRAND.siteLabel}</span>
            <Icon name="arrowUpRight" size={13} />
          </a>
          <span className="chip chip-green">
            <span className="pulse-dot" /> Quality Green
          </span>
          <button
            className="icon-btn"
            aria-label="Open inbox"
            onClick={() => setPage('inbox')}
          >
            <Icon name="bell" size={18} />
            <span className="notify-dot" />
          </button>
          <div className="avatar" title="Evaara admin">
            ET
          </div>
        </div>
      </header>

      {showFilters && (
        <div className="filterbar">
          <div className="filter-group">
            <label className="select-field">
              <span className="select-label">
                <Icon name="globe" size={13} /> State
              </span>
              <select
                value={scope.state}
                onChange={(event) => setState(event.target.value)}
                aria-label="Select state"
              >
                <option value="all">All states</option>
                {STATES.map((state) => (
                  <option key={state.name} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </select>
            </label>

            {scope.state !== 'all' && (
              <label className="select-field district-field">
                <span className="select-label">
                  <Icon name="pin" size={13} /> District
                </span>
                <select
                  value={scope.district}
                  onChange={(event) => setDistrict(event.target.value)}
                  aria-label="Select district"
                >
                  <option value="all">All districts</option>
                  {STATES.find((state) => state.name === scope.state)?.districts.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="filter-actions">
            <span className="scope-count">
              <Icon name="users" size={14} />
              {num(scopedContacts.length)} contacts in scope
            </span>
            <button className="btn btn-ghost" onClick={onUpload}>
              <Icon name="upload" size={16} /> Upload Excel
            </button>
            <button className="btn btn-primary" onClick={onCompose}>
              <Icon name="send" size={16} /> New broadcast
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

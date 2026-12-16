import { useState } from 'react';
import { useStore } from '../store';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { BRAND } from '../data/brand';
import { num } from '../lib/format';

interface Toggle {
  id: string;
  label: string;
  detail: string;
  locked?: boolean;
  value: boolean;
}

export function Settings() {
  const { notify, resetDemo, contacts, campaigns } = useStore();
  const [wabaId, setWabaId] = useState('1029 3847 5610 2938');
  const [phoneId, setPhoneId] = useState('8462 0193 7745 2201');
  const [token, setToken] = useState('EAAG••••••••••••••••••••••••');
  const [verifyToken, setVerifyToken] = useState('evaara-broadcast-verify');
  const [dailyLimit, setDailyLimit] = useState('2000');

  const [toggles, setToggles] = useState<Toggle[]>([
    {
      id: 'optin',
      label: 'Only send to opted-in contacts',
      detail: 'Server-side gate on every campaign. Turns off only with a compliance sign-off.',
      locked: true,
      value: true,
    },
    {
      id: 'stop',
      label: 'Process STOP automatically',
      detail: 'Opt-outs apply across all campaigns and future Excel uploads.',
      value: true,
    },
    {
      id: 'pause',
      label: 'Auto-pause on high opt-outs',
      detail: 'Pause a send if opt-outs cross 2% or failures cross 5%.',
      value: true,
    },
    {
      id: 'retry',
      label: 'Retry temporary failures',
      detail: 'Exponential backoff, suppressed after repeated failures.',
      value: true,
    },
  ]);

  const flip = (id: string) => {
    setToggles((current) =>
      current.map((toggle) =>
        toggle.id === id && !toggle.locked ? { ...toggle, value: !toggle.value } : toggle,
      ),
    );
  };

  return (
    <div className="page settings-page">
      <Card className="brand-card" padded={false}>
        <div className="brand-hero">
          <div className="brand-hero-media">
            <img src={BRAND.logo} alt={BRAND.name} />
          </div>
          <div className="brand-hero-text">
            <p className="eyebrow">Workspace owner</p>
            <h2>{BRAND.name}</h2>
            <p className="brand-tagline">{BRAND.tagline} {BRAND.stores}.</p>
            <div className="brand-links">
              <a href={BRAND.site} target="_blank" rel="noreferrer">
                <Icon name="globe" size={14} /> {BRAND.siteLabel}
              </a>
              <a href={BRAND.supportLink} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={14} /> {BRAND.supportPhone}
              </a>
              <a href={BRAND.instagram} target="_blank" rel="noreferrer">
                <Icon name="sparkle" size={14} /> Instagram
              </a>
              <a href={BRAND.facebook} target="_blank" rel="noreferrer">
                <Icon name="users" size={14} /> Facebook
              </a>
            </div>
          </div>
          <div className="brand-hero-side">
            <span className="tag">Retail · B2B</span>
            <span className="tag tag-muted">Since 2025</span>
            <a className="btn btn-ghost btn-sm" href={BRAND.whatsappChannel} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={15} /> Channel
            </a>
          </div>
        </div>
      </Card>

      <Card
        title="WhatsApp Cloud API"
        subtitle="Credentials stay server-side in production. This screen is a local mock."
        action={<span className="badge badge-green">Connected</span>}
      >
        <div className="form-grid">
          <label className="field">
            <span>WhatsApp Business Account ID</span>
            <input className="text-input" value={wabaId} onChange={(event) => setWabaId(event.target.value)} />
          </label>
          <label className="field">
            <span>Phone number ID</span>
            <input className="text-input" value={phoneId} onChange={(event) => setPhoneId(event.target.value)} />
          </label>
          <label className="field">
            <span>Permanent access token</span>
            <input
              className="text-input"
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Webhook verify token</span>
            <input
              className="text-input"
              value={verifyToken}
              onChange={(event) => setVerifyToken(event.target.value)}
            />
          </label>
          <label className="field span-2">
            <span>Webhook URL</span>
            <div className="input-row">
              <input className="text-input mono" readOnly value="https://api.evaara-tech.com/webhooks/whatsapp" />
              <button
                className="btn btn-ghost"
                onClick={() => {
                  void navigator.clipboard?.writeText('https://api.evaara-tech.com/webhooks/whatsapp');
                  notify('Webhook URL copied');
                }}
              >
                Copy
              </button>
            </div>
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" onClick={() => notify('API settings saved (mock)')}>
            Save connection
          </button>
          <button className="btn btn-ghost" onClick={() => notify('Verification test queued (mock)', 'info')}>
            Send test message
          </button>
        </div>
      </Card>

      <div className="settings-grid">
        <Card title="Broadcast guardrails" subtitle="These rules are applied by the server, never the browser.">
          <div className="toggle-list">
            {toggles.map((toggle) => (
              <div className="toggle-row" key={toggle.id}>
                <div>
                  <strong>{toggle.label}</strong>
                  <p>{toggle.detail}</p>
                </div>
                <button
                  className={`switch${toggle.value ? ' on' : ''}${toggle.locked ? ' locked' : ''}`}
                  onClick={() => flip(toggle.id)}
                  aria-pressed={toggle.value}
                  aria-label={toggle.label}
                >
                  <span />
                </button>
              </div>
            ))}
          </div>

          <div className="inline-fields">
            <label className="field">
              <span>Daily recipient limit</span>
              <input
                className="text-input"
                inputMode="numeric"
                value={dailyLimit}
                onChange={(event) => setDailyLimit(event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <label className="field">
              <span>Auto-pause threshold</span>
              <input className="text-input" value="2% opt-outs · 5% failures" readOnly />
            </label>
          </div>

          <button className="btn btn-primary" onClick={() => notify('Guardrails updated (mock)')}>
            Save guardrails
          </button>
        </Card>

        <Card title="Workspace" subtitle="Team roles and data controls.">
          <div className="role-table">
            {[
              { role: 'Admin', person: 'Nom', can: 'Send, settings, exports' },
              { role: 'Marketer', person: 'Priya', can: 'Create campaigns' },
              { role: 'Viewer', person: 'Audit', can: 'Reports only' },
            ].map((row) => (
              <div className="role-row" key={row.role}>
                <span className="role-badge">{row.role}</span>
                <div>
                  <strong>{row.person}</strong>
                  <span>{row.can}</span>
                </div>
                <Icon name="shield" size={16} />
              </div>
            ))}
          </div>

          <div className="workspace-stats">
            <div><span>Contacts</span><strong>{num(contacts.length)}</strong></div>
            <div><span>Campaigns</span><strong>{num(campaigns.length)}</strong></div>
          </div>

          <div className="danger-zone">
            <div>
              <strong>Reset demo data</strong>
              <p>Restores the seeded contacts, campaigns and inbox. Uploads are lost.</p>
            </div>
            <button
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm('Reset all demo data and restore seeds?')) {
                  resetDemo();
                  notify('Demo data restored', 'info');
                }
              }}
            >
              <Icon name="refresh" size={15} /> Reset
            </button>
          </div>
        </Card>
      </div>

      <Card title="Cost reference" subtitle="Meta India marketing rate used in every estimate.">
        <div className="cost-table">
          <div><span>Marketing message</span><strong>₹0.8631</strong><em>per delivered message</em></div>
          <div><span>GST</span><strong>18%</strong><em>on Meta charges</em></div>
          <div><span>Effective per message</span><strong>₹1.0185</strong><em>delivered only</em></div>
          <div><span>Service replies</span><strong>1,000 free / month</strong><em>then ₹0.115 each</em></div>
        </div>
      </Card>
    </div>
  );
}

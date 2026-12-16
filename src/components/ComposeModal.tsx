import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { TEMPLATES } from '../data/mock';
import { STATES, getState } from '../data/regions';
import { CATALOG, productById } from '../data/catalog';
import { BRAND } from '../data/brand';
import { formatPhone, inr, num } from '../lib/format';

const DAILY_LIMIT = 2000;
const USED_TODAY = 1640;
const RATE = 0.8631;
const GST = 1.18;

interface ComposeModalProps {
  onClose: () => void;
  preset?: { state: string; districts: string[]; productId?: string } | null;
}

export function ComposeModal({ onClose, preset }: ComposeModalProps) {
  const { scope, contacts, queueCampaign, notify, setPage } = useStore();

  const initialDistricts =
    preset?.districts?.length
      ? preset.districts
      : scope.district !== 'all'
        ? [scope.district]
        : [];

  const [stateName, setStateName] = useState(
    preset?.state || (scope.state !== 'all' ? scope.state : 'Maharashtra'),
  );
  const [districts, setDistricts] = useState<string[]>(initialDistricts);
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [productId, setProductId] = useState(
    preset?.productId ?? TEMPLATES[0].productId ?? CATALOG[0].id,
  );
  const [campaignName, setCampaignName] = useState(
    `December wholesale · ${initialDistricts.length === 1 ? initialDistricts[0] : stateName}`,
  );
  const [schedule, setSchedule] = useState<'now' | 'later'>('now');
  const [scheduleAt, setScheduleAt] = useState('');
  const [search, setSearch] = useState('');

  const stateInfo = getState(stateName);
  const template = TEMPLATES.find((item) => item.id === templateId) ?? TEMPLATES[0];
  const product = productById(productId) ?? CATALOG[0];

  const inState = useMemo(
    () => contacts.filter((contact) => contact.state === stateName),
    [contacts, stateName],
  );

  const inDistricts = useMemo(
    () =>
      districts.length
        ? inState.filter((contact) => districts.includes(contact.district))
        : inState,
    [inState, districts],
  );

  const eligible = useMemo(
    () => inDistricts.filter((contact) => contact.optIn === 'opted_in'),
    [inDistricts],
  );

  const skippedUnknown = inDistricts.filter((contact) => contact.optIn === 'unknown').length;
  const skippedOptOut = inDistricts.filter((contact) => contact.optIn === 'opted_out').length;
  const remaining = Math.max(DAILY_LIMIT - USED_TODAY, 0);
  const cost = eligible.length * RATE * GST;
  const overLimit = eligible.length > remaining;

  const visibleDistricts = (stateInfo?.districts ?? []).filter((district) =>
    district.toLowerCase().includes(search.toLowerCase()),
  );

  const toggleDistrict = (district: string) => {
    setDistricts((current) =>
      current.includes(district)
        ? current.filter((item) => item !== district)
        : [...current, district],
    );
  };

  const chooseState = (next: string) => {
    setStateName(next);
    setDistricts([]);
    setCampaignName(`December wholesale · ${next}`);
  };

  const submit = () => {
    if (!eligible.length || !campaignName.trim()) return;
    const campaign = queueCampaign({
      name: campaignName.trim(),
      template: template.name,
      state: stateName,
      districts: districts.length ? districts : stateInfo?.districts ?? [],
      recipients: eligible,
      schedule,
      productId,
    });
    notify(
      schedule === 'now'
        ? `“${campaign.name}” queued for ${num(eligible.length)} opted-in contacts`
        : `“${campaign.name}” scheduled for ${num(eligible.length)} contacts`,
      'success',
    );
    setPage('campaigns');
    onClose();
  };

  const footer = (
    <>
      <div className="compose-foot-summary">
        <span className="dot-label"><span className="pulse-dot" /> {num(eligible.length)} opted-in</span>
        <span className="muted">·</span>
        <span>Est. {inr(cost)} <span className="muted">incl. GST</span></span>
        <span className="muted">·</span>
        <span className={overLimit ? 'text-danger' : 'muted'}>
          {num(remaining)} left in today’s 2,000 limit
        </span>
      </div>
      <div className="foot-actions">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button
          className="btn btn-primary"
          onClick={submit}
          disabled={!eligible.length || overLimit || !campaignName.trim()}
        >
          <Icon name="send" size={16} />
          {schedule === 'now' ? 'Queue broadcast' : 'Schedule broadcast'}
        </button>
      </div>
    </>
  );

  return (
    <Modal
      title="New broadcast"
      subtitle="Build a district audience, preview an approved template, then queue it."
      onClose={onClose}
      width="xl"
      footer={footer}
    >
      <div className="compose-layout">
        <div className="compose-form">
          <section className="compose-section">
            <header>
              <span className="step-num">1</span>
              <div>
                <h4>Campaign details</h4>
                <p>Name this send so the team can find it later.</p>
              </div>
            </header>
            <input
              className="text-input"
              value={campaignName}
              onChange={(event) => setCampaignName(event.target.value)}
              placeholder="e.g. Solapur wholesale rates · December"
              maxLength={70}
            />
          </section>

          <section className="compose-section">
            <header>
              <span className="step-num">2</span>
              <div>
                <h4>State & districts</h4>
                <p>Leave all districts unchecked to target the whole state.</p>
              </div>
            </header>

            <div className="audience-controls">
              <label className="select-field">
                <span className="select-label">State</span>
                <select value={stateName} onChange={(event) => chooseState(event.target.value)}>
                  {STATES.map((state) => (
                    <option key={state.name} value={state.name}>
                      {state.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="select-field grow">
                <span className="select-label">Find district</span>
                <span className="input-with-icon">
                  <Icon name="search" size={15} />
                  <input
                    className="text-input"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Solapur, Pune, Nagpur…"
                  />
                </span>
              </label>
            </div>

            <div className="district-toolbar">
              <span>{districts.length ? `${districts.length} selected` : 'All districts'}</span>
              <div>
                <button
                  className="link-btn"
                  onClick={() => setDistricts(visibleDistricts)}
                >
                  Select all
                </button>
                <button className="link-btn" onClick={() => setDistricts([])}>Clear</button>
              </div>
            </div>

            <div className="district-chips">
              {visibleDistricts.map((district) => (
                <label
                  key={district}
                  className={`district-chip${districts.includes(district) ? ' selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={districts.includes(district)}
                    onChange={() => toggleDistrict(district)}
                  />
                  <span>{district}</span>
                </label>
              ))}
              {!visibleDistricts.length && (
                <p className="muted small">No district matches “{search}”.</p>
              )}
            </div>

            <div className="audience-summary">
              <div>
                <strong>{num(eligible.length)}</strong>
                <span>opted-in recipients</span>
              </div>
              <div>
                <strong>{num(skippedUnknown)}</strong>
                <span>unknown consent (skipped)</span>
              </div>
              <div>
                <strong>{num(skippedOptOut)}</strong>
                <span>opted out (suppressed)</span>
              </div>
            </div>
          </section>

          <section className="compose-section">
            <header>
              <span className="step-num">3</span>
              <div>
                <h4>Approved template</h4>
                <p>Marketing templates must carry a STOP instruction.</p>
              </div>
            </header>
            <div className="template-list">
              {TEMPLATES.map((item) => (
                <label
                  key={item.id}
                  className={`template-option${templateId === item.id ? ' selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="template"
                    checked={templateId === item.id}
                    onChange={() => {
                      setTemplateId(item.id);
                      if (item.productId) setProductId(item.productId);
                    }}
                  />
                  <span className="template-radio" />
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      {item.category} · {item.variables.length} variable · {item.cta}
                    </span>
                  </div>
                  <span className="badge badge-green">Approved</span>
                </label>
              ))}
            </div>

            <p className="field-label">Header image · Evaara catalogue</p>
            <div className="product-picker">
              {CATALOG.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`product-option${item.id === productId ? ' selected' : ''}`}
                  onClick={() => setProductId(item.id)}
                  title={item.name}
                >
                  <span className="product-option-img">
                    <img src={item.image} alt="" loading="lazy" />
                  </span>
                  <span className="product-option-name">{item.short}</span>
                  <span className="product-option-price">{inr(item.price)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="compose-section">
            <header>
              <span className="step-num">4</span>
              <div>
                <h4>When to send</h4>
                <p>Queues respect the 2,000 / 24h messaging limit.</p>
              </div>
            </header>
            <div className="segmented">
              <button
                className={schedule === 'now' ? 'active' : ''}
                onClick={() => setSchedule('now')}
              >
                Send now
              </button>
              <button
                className={schedule === 'later' ? 'active' : ''}
                onClick={() => setSchedule('later')}
              >
                Schedule
              </button>
            </div>
            {schedule === 'later' && (
              <input
                type="datetime-local"
                className="text-input"
                value={scheduleAt}
                onChange={(event) => setScheduleAt(event.target.value)}
              />
            )}
            {overLimit && (
              <div className="alert alert-warn">
                <Icon name="alert" size={16} />
                This audience exceeds the {num(remaining)} messages left today. Uncheck districts or
                schedule for after midnight.
              </div>
            )}
          </section>
        </div>

        <aside className="compose-preview">
          <div className="preview-head">
            <span>Live preview</span>
            <span className="badge badge-grey">{template.category}</span>
          </div>

          <div className="wa-preview">
            <div className="wa-header-bar">
              <span className="wa-avatar">ET</span>
              <div>
                <strong>{BRAND.name}</strong>
                <span>Business account</span>
              </div>
              <Icon name="dots" size={16} />
            </div>
            <div className="wa-canvas">
              <div className="wa-bubble">
                <div className="wa-image">
                  <img src={product.image} alt={product.name} />
                  <span className="wa-price">{inr(product.price)}</span>
                </div>
                <strong className="wa-bubble-header">{template.header}</strong>
                <p>{template.body.replace('{{1}}', 'Rajesh')}</p>
                <span className="wa-bubble-footer">{template.footer}</span>
                <button className="wa-cta">{template.cta}</button>
                <span className="wa-time">11:42 AM <Icon name="check" size={12} /></span>
              </div>
            </div>
          </div>

          <div className="cost-card">
            <h4>Cost estimate</h4>
            <div className="cost-row">
              <span>Recipients</span>
              <strong>{num(eligible.length)}</strong>
            </div>
            <div className="cost-row">
              <span>Marketing rate</span>
              <strong>₹{RATE.toFixed(4)}</strong>
            </div>
            <div className="cost-row">
              <span>GST 18%</span>
              <strong>₹{(eligible.length * RATE * (GST - 1)).toFixed(2)}</strong>
            </div>
            <div className="cost-row total">
              <span>Total</span>
              <strong>{inr(cost)}</strong>
            </div>
            <p className="cost-note">Meta charges only for delivered messages.</p>
          </div>

          <div className="compliance-card">
            <h4><Icon name="shield" size={15} /> Pre-send checks</h4>
            <ul className="check-list">
              <li><Icon name="check" size={14} /> Recipients opted in, not opted out</li>
              <li><Icon name="check" size={14} /> Template approved with STOP</li>
              <li><Icon name="check" size={14} /> Audience within daily limit</li>
              <li><Icon name="check" size={14} /> Quality rating Green</li>
            </ul>
          </div>

          <p className="preview-sample">
            Sample contact: <strong>Rajesh Kulkarni</strong> · {formatPhone('919822012345')}
          </p>
        </aside>
      </div>
    </Modal>
  );
}

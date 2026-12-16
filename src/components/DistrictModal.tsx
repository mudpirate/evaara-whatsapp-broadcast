import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { getState } from '../data/regions';
import { num } from '../lib/format';
import { computeStats } from '../lib/stats';

interface DistrictModalProps {
  state: string;
  onClose: () => void;
  onCompose: (preset: { state: string; districts: string[] }) => void;
}

export function DistrictModal({ state, onClose, onCompose }: DistrictModalProps) {
  const { contacts } = useStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const stateInfo = getState(state);
  const districts = stateInfo?.districts ?? [];

  const rows = useMemo(() => {
    return districts.map((district) => {
      const districtContacts = contacts.filter(
        (contact) => contact.state === state && contact.district === district,
      );
      const stats = computeStats(districtContacts);
      return {
        district,
        shops: stats.total,
        optedIn: stats.optedIn,
        valid: stats.delivered,
        read: stats.read,
      };
    });
  }, [contacts, districts, state]);

  const visibleRows = rows.filter((row) =>
    row.district.toLowerCase().includes(search.toLowerCase()),
  );

  const totals = rows.reduce(
    (acc, row) => ({
      shops: acc.shops + row.shops,
      optedIn: acc.optedIn + row.optedIn,
      valid: acc.valid + row.valid,
    }),
    { shops: 0, optedIn: 0, valid: 0 },
  );

  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((row) => selected.includes(row.district));

  const toggle = (district: string) => {
    setSelected((current) =>
      current.includes(district)
        ? current.filter((item) => item !== district)
        : [...current, district],
    );
  };

  const selectedShops = rows
    .filter((row) => selected.includes(row.district))
    .reduce((sum, row) => sum + row.optedIn, 0);

  return (
    <Modal
      title={`${state} districts`}
      subtitle={`${districts.length} districts · pick where this broadcast should land.`}
      onClose={onClose}
      width="lg"
      footer={
        <>
          <span className="foot-note">
            {selected.length
              ? `${selected.length} districts · ${num(selectedShops)} opted-in shops`
              : 'Select districts, or continue with the whole state.'}
          </span>
          <div className="foot-actions">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                onCompose({
                  state,
                  districts: selected.length ? selected : districts,
                });
                onClose();
              }}
            >
              Continue <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </>
      }
    >
      <div className="district-stats">
        <div>
          <strong>{num(totals.shops)}</strong>
          <span>contacts</span>
        </div>
        <div>
          <strong>{num(totals.valid)}</strong>
          <span>delivered before</span>
        </div>
        <div>
          <strong>{num(totals.optedIn)}</strong>
          <span>opted in</span>
        </div>
      </div>

      <div className="district-tools">
        <span className="input-with-icon grow">
          <Icon name="search" size={15} />
          <input
            className="text-input"
            placeholder="Search districts…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setSelected(allVisibleSelected ? [] : visibleRows.map((row) => row.district))
          }
        >
          {allVisibleSelected ? 'Clear all' : 'Select all'}
        </button>
      </div>

      <div className="district-table-head">
        <span />
        <span>District</span>
        <span>Contacts</span>
        <span>Delivered</span>
        <span>Opted in</span>
      </div>

      <div className="district-list">
        {visibleRows.map((row) => {
          const checked = selected.includes(row.district);
          return (
            <label key={row.district} className={`district-row${checked ? ' checked' : ''}`}>
              <span className="checkbox">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(row.district)}
                />
                <span className="checkbox-box">
                  <Icon name="check" size={12} />
                </span>
              </span>
              <span className="district-name">{row.district}</span>
              <span className="mono">{num(row.shops)}</span>
              <span className="mono">{num(row.valid)}</span>
              <span className="mono accent">{num(row.optedIn)}</span>
            </label>
          );
        })}
        {!visibleRows.length && <p className="empty-note">No district matches “{search}”.</p>}
      </div>
    </Modal>
  );
}

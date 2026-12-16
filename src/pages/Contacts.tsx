import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { DeliveryBadge, OptInBadge } from '../components/StatusBadge';
import { displayPhone } from '../lib/importer';
import { downloadText, toCsv } from '../lib/download';
import { formatDate, num } from '../lib/format';
import type { OptInStatus, Source } from '../types';

const SOURCE_LABEL: Record<Source, string> = {
  scraped: 'Scraped list',
  excel: 'Excel upload',
  qr: 'QR / counter',
  website: 'Website form',
  walk_in: 'Walk-in',
  ads: 'Click-to-WhatsApp',
};

interface ContactsProps {
  onUpload: () => void;
}

export function Contacts({ onUpload }: ContactsProps) {
  const { scopedContacts, scope } = useStore();
  const [search, setSearch] = useState('');
  const [consent, setConsent] = useState<'all' | OptInStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return scopedContacts
      .filter((contact) => (consent === 'all' ? true : contact.optIn === consent))
      .filter((contact) => {
        if (!query) return true;
        return (
          contact.shopName.toLowerCase().includes(query) ||
          contact.district.toLowerCase().includes(query) ||
          contact.phone.includes(query.replace(/\D/g, ''))
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [scopedContacts, consent, search]);

  useEffect(() => {
    setPage(1);
  }, [search, consent, scope.state, scope.district]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const counts = useMemo(() => {
    return {
      all: scopedContacts.length,
      opted_in: scopedContacts.filter((contact) => contact.optIn === 'opted_in').length,
      unknown: scopedContacts.filter((contact) => contact.optIn === 'unknown').length,
      opted_out: scopedContacts.filter((contact) => contact.optIn === 'opted_out').length,
    };
  }, [scopedContacts]);

  const exportCsv = () => {
    const header = ['Shop name', 'Phone', 'State', 'District', 'Consent', 'Last status', 'Source', 'Updated'];
    const rows = filtered.map((contact) => [
      contact.shopName,
      contact.phone,
      contact.state,
      contact.district,
      contact.optIn,
      contact.lastStatus,
      contact.source,
      contact.updatedAt,
    ]);
    downloadText('contacts-export.csv', toCsv([header, ...rows]));
  };

  return (
    <div className="page">
      <div className="contact-stats">
        <button
          className={`mini-stat${consent === 'all' ? ' selected' : ''}`}
          onClick={() => setConsent('all')}
        >
          <span>All contacts</span>
          <strong>{num(counts.all)}</strong>
        </button>
        <button
          className={`mini-stat tone-green${consent === 'opted_in' ? ' selected' : ''}`}
          onClick={() => setConsent('opted_in')}
        >
          <span>Opted in</span>
          <strong>{num(counts.opted_in)}</strong>
        </button>
        <button
          className={`mini-stat tone-grey${consent === 'unknown' ? ' selected' : ''}`}
          onClick={() => setConsent('unknown')}
        >
          <span>Unknown consent</span>
          <strong>{num(counts.unknown)}</strong>
        </button>
        <button
          className={`mini-stat tone-red${consent === 'opted_out' ? ' selected' : ''}`}
          onClick={() => setConsent('opted_out')}
        >
          <span>Opted out</span>
          <strong>{num(counts.opted_out)}</strong>
        </button>
      </div>

      <Card padded={false}>
        <div className="table-toolbar">
          <span className="search-field">
            <Icon name="search" size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search shop, district or number…"
            />
          </span>
          <div className="toolbar-actions">
            <span className="muted small">
              {num(filtered.length)} rows
              {scope.state !== 'all' && ` · ${scope.district === 'all' ? scope.state : scope.district}`}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={exportCsv}>
              <Icon name="download" size={15} /> Export
            </button>
            <button className="btn btn-primary btn-sm" onClick={onUpload}>
              <Icon name="upload" size={15} /> Upload Excel
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Shop</th>
                <th>Mobile</th>
                <th>State · District</th>
                <th>Consent</th>
                <th>Last status</th>
                <th>Source</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((contact) => (
                <tr key={contact.id}>
                  <td>
                    <span className="cell-stack">
                      <strong>{contact.shopName}</strong>
                      <span>{contact.id.startsWith('imp_') ? 'Imported from Excel' : 'Seeded directory'}</span>
                    </span>
                  </td>
                  <td className="mono">{displayPhone(contact.phone)}</td>
                  <td>
                    <span className="cell-stack">
                      <strong>{contact.district}</strong>
                      <span>{contact.state}</span>
                    </span>
                  </td>
                  <td><OptInBadge status={contact.optIn} /></td>
                  <td><DeliveryBadge status={contact.lastStatus} /></td>
                  <td className="muted">{SOURCE_LABEL[contact.source]}</td>
                  <td className="muted">{formatDate(contact.updatedAt)}</td>
                </tr>
              ))}
              {!visible.length && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    <Icon name="users" size={22} />
                    <strong>No contacts in this view</strong>
                    <span>Upload an Excel sheet or clear the filters.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="table-footer">
          <span className="muted small">
            {filtered.length
              ? `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)} of ${num(filtered.length)}`
              : 'No rows to show'}
          </span>
          <div className="pager">
            <button
              className="icon-btn"
              disabled={safePage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <Icon name="arrowLeft" size={16} />
            </button>
            <span>Page {safePage} of {totalPages}</span>
            <button
              className="icon-btn"
              disabled={safePage === totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </footer>
      </Card>

      <p className="page-note">
        <Icon name="shield" size={14} /> Consent is enforced server-side before any send. Numbers
        uploaded from scraped sheets stay <strong>Unknown</strong> until they reply or opt in.
      </p>
    </div>
  );
}

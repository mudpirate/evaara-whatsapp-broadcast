import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { downloadText, toCsv } from '../lib/download';
import { displayPhone, analyseRows, detectMapping, SAMPLE_ROWS, type ColumnMapping, type ImportSummary } from '../lib/importer';
import { num } from '../lib/format';
import type { Contact } from '../types';

type Step = 'upload' | 'review' | 'done';

const FIELD_LABELS: { key: keyof ColumnMapping; label: string; hint: string }[] = [
  { key: 'shopName', label: 'Shop name', hint: 'Firm or retailer name' },
  { key: 'phone', label: 'Mobile number', hint: '10-digit Indian mobile' },
  { key: 'state', label: 'State', hint: 'Maharashtra, Goa, Karnataka' },
  { key: 'district', label: 'District', hint: 'Matched to master list' },
];

export function UploadModal({ onClose }: { onClose: () => void }) {
  const { contacts, addContacts, notify, scope, setPage } = useStore();
  const [step, setStep] = useState<Step>('upload');
  const [fileName, setFileName] = useState('');
  const [sheetName, setSheetName] = useState('');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    shopName: '',
    phone: '',
    state: '',
    district: '',
  });
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [finalSummary, setFinalSummary] = useState<ImportSummary | null>(null);
  const [activeTab, setActiveTab] = useState<'import' | 'skipped'>('import');
  const inputRef = useRef<HTMLInputElement>(null);

  const existingPhones = useMemo(() => new Set(contacts.map((contact) => contact.phone)), [contacts]);
  const optOutPhones = useMemo(
    () => new Set(contacts.filter((contact) => contact.optIn === 'opted_out').map((contact) => contact.phone)),
    [contacts],
  );

  const fallbackState = scope.state !== 'all' ? scope.state : '';
  const fallbackDistrict = scope.district !== 'all' ? scope.district : '';

  const { parsed, summary } = useMemo(
    () =>
      analyseRows(rows, mapping, {
        existingPhones,
        optOutPhones,
        fallbackState,
        fallbackDistrict,
      }),
    [rows, mapping, existingPhones, optOutPhones, fallbackState, fallbackDistrict],
  );

  const willImport = useMemo(
    () => parsed.filter((row) => row.status === 'ready' || row.status === 'opted_out'),
    [parsed],
  );
  const skipped = useMemo(
    () => parsed.filter((row) => row.status === 'duplicate' || row.status === 'existing' || row.status === 'invalid'),
    [parsed],
  );

  const readFile = async (file: File) => {
    setError('');
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setError('Only .xlsx, .xls and .csv files are supported.');
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheet];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
        raw: true,
      });
      if (!json.length) {
        setError('That sheet has no data rows. Check the first sheet of the workbook.');
        return;
      }
      const headerList = Object.keys(json[0]);
      setFileName(file.name);
      setSheetName(firstSheet);
      setRows(json);
      setHeaders(headerList);
      setMapping(detectMapping(headerList));
      setStep('review');
    } catch {
      setError('Could not read that file. Try re-saving it as .xlsx or .csv and upload again.');
    }
  };

  const downloadSample = () => {
    const header = Object.keys(SAMPLE_ROWS[0]);
    const csv = toCsv([header, ...SAMPLE_ROWS.map((row) => Object.values(row))]);
    downloadText('broadcast-contacts-sample.csv', csv);
  };

  const doImport = () => {
    const fresh: Contact[] = willImport
      .filter((row) => row.phone)
      .map((row, index) => ({
        id: `imp_${Date.now()}_${index}`,
        shopName: row.shopName,
        phone: row.phone as string,
        state: row.state,
        district: row.district,
        optIn: row.status === 'opted_out' ? 'opted_out' : 'unknown',
        lastStatus: 'none',
        source: 'excel',
        updatedAt: new Date().toISOString(),
      }));
    addContacts(fresh);
    setImportedCount(fresh.length);
    setFinalSummary(summary);
    setStep('done');
    notify(`${fresh.length} contacts imported from ${fileName}`, 'success');
  };

  const reset = () => {
    setStep('upload');
    setFileName('');
    setSheetName('');
    setRows([]);
    setHeaders([]);
    setError('');
    setImportedCount(0);
    setFinalSummary(null);
    setActiveTab('import');
  };

  const footer = (() => {
    if (step === 'upload') {
      return (
        <>
          <span className="foot-note">
            <Icon name="shield" size={15} /> Numbers are cleaned and deduplicated before saving.
          </span>
          <div className="foot-actions">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={() => inputRef.current?.click()}>
              <Icon name="upload" size={16} /> Choose file
            </button>
          </div>
        </>
      );
    }
    if (step === 'review') {
      return (
        <>
          <span className="foot-note">
            <Icon name="shield" size={15} /> Imported numbers start as <strong>Unknown</strong> opt-in — they are not broadcast to.
          </span>
          <div className="foot-actions">
            <button className="btn btn-ghost" onClick={reset}>
              <Icon name="arrowLeft" size={16} /> Back
            </button>
            <button className="btn btn-primary" onClick={doImport} disabled={!willImport.length}>
              Import {num(willImport.length)} contacts
            </button>
          </div>
        </>
      );
    }
    return (
      <>
        <span className="foot-note">
          <Icon name="check" size={15} /> Saved to the contacts database for this workspace.
        </span>
        <div className="foot-actions">
          <button className="btn btn-ghost" onClick={reset}>Upload another</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setPage('contacts');
              onClose();
            }}
          >
            View contacts <Icon name="arrowRight" size={16} />
          </button>
        </div>
      </>
    );
  })();

  return (
    <Modal
      title="Upload Excel sheet"
      subtitle="Clean, tag and import a district-wise contact list."
      onClose={onClose}
      width="xl"
      footer={footer}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void readFile(file);
          event.target.value = '';
        }}
      />

      {step === 'upload' && (
        <div className="upload-step">
          <div
            className={`dropzone${dragOver ? ' drag-over' : ''}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              const file = event.dataTransfer.files?.[0];
              if (file) void readFile(file);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click();
            }}
          >
            <span className="dropzone-icon">
              <Icon name="file" size={26} />
            </span>
            <strong>Drop your Excel sheet here</strong>
            <p>or click to browse · .xlsx, .xls, .csv · up to 5,000 rows</p>
            <span className="dropzone-hint">Expected columns: Shop Name, Phone, State, District</span>
          </div>

          {error && (
            <div className="alert alert-error">
              <Icon name="alert" size={16} /> {error}
            </div>
          )}

          <div className="upload-row">
            <div className="panel panel-soft">
              <h4>Need the format?</h4>
              <p>Download a sample sheet with clean district names, then swap in your own numbers.</p>
              <button className="btn btn-ghost btn-sm" onClick={downloadSample}>
                <Icon name="download" size={15} /> Sample CSV
              </button>
            </div>
            <div className="panel panel-soft">
              <h4>What happens on import</h4>
              <ul className="check-list">
                <li><Icon name="check" size={14} /> Numbers normalised to 91XXXXXXXXXX</li>
                <li><Icon name="check" size={14} /> Duplicates removed and reported</li>
                <li><Icon name="check" size={14} /> State & district matched to master list</li>
                <li><Icon name="check" size={14} /> Previous opt-outs stay suppressed</li>
              </ul>
            </div>
          </div>

          <p className="upload-disclaimer">
            <Icon name="alert" size={15} />
            A scraped list is a prospect list, not an audience. Sends only go to opted-in
            contacts — everyone imported here stays <strong>Unknown</strong> until they opt in.
          </p>
        </div>
      )}

      {step === 'review' && (
        <div className="review-step">
          <div className="file-strip">
            <span className="file-icon"><Icon name="file" size={18} /></span>
            <div>
              <strong>{fileName}</strong>
              <span>
                Sheet “{sheetName}” · {num(rows.length)} rows detected
              </span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={reset}>
              Change file
            </button>
          </div>

          <div className="mapping-grid">
            {FIELD_LABELS.map((field) => (
              <label className="select-field" key={field.key}>
                <span className="select-label">{field.label}</span>
                <select
                  value={mapping[field.key]}
                  onChange={(event) =>
                    setMapping((current) => ({ ...current, [field.key]: event.target.value }))
                  }
                >
                  <option value="">— not in file —</option>
                  {headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
                <small>{field.hint}</small>
              </label>
            ))}
          </div>

          {!mapping.state && scope.state === 'all' && (
            <div className="alert alert-warn">
              <Icon name="alert" size={16} />
              No State column mapped. Pick a state in the top filter bar, or map a column, so every
              row can be tagged to a district.
            </div>
          )}
          {!mapping.district && scope.district === 'all' && mapping.state && (
            <div className="alert alert-warn">
              <Icon name="alert" size={16} />
              No District column mapped. Rows will be rejected unless a district is selected in the
              filter bar.
            </div>
          )}

          <div className="summary-grid">
            <div className="summary-tile">
              <span>Rows read</span>
              <strong>{num(summary.total)}</strong>
            </div>
            <div className="summary-tile good">
              <span>Ready to import</span>
              <strong>{num(summary.ready + summary.optedOut)}</strong>
            </div>
            <div className="summary-tile">
              <span>Duplicates</span>
              <strong>{num(summary.duplicate + summary.existing)}</strong>
            </div>
            <div className="summary-tile bad">
              <span>Invalid</span>
              <strong>{num(summary.invalid)}</strong>
            </div>
            <div className="summary-tile">
              <span>Opt-outs kept</span>
              <strong>{num(summary.optedOut)}</strong>
            </div>
          </div>

          <div className="tabs">
            <button
              className={activeTab === 'import' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('import')}
            >
              Will import <span>{num(willImport.length)}</span>
            </button>
            <button
              className={activeTab === 'skipped' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('skipped')}
            >
              Skipped / rejected <span>{num(skipped.length)}</span>
            </button>
            <button
              className="tab tab-action"
              onClick={() => {
                const rowsToExport =
                  activeTab === 'import'
                    ? [['Row', 'Shop name', 'Phone', 'State', 'District', 'Note'],
                       ...willImport.map((row) => [
                         row.rowNumber, row.shopName, row.phone ?? '', row.state, row.district,
                         row.status === 'opted_out' ? 'Previously opted out' : 'Ready',
                       ])]
                    : [['Row', 'Shop name', 'Phone', 'State', 'District', 'Reason'],
                       ...skipped.map((row) => [
                         row.rowNumber, row.shopName, row.phone ?? '', row.state, row.district, row.reason ?? '',
                       ])];
                downloadText(`${activeTab === 'import' ? 'import-preview' : 'rejected-rows'}.csv`, toCsv(rowsToExport));
              }}
            >
              <Icon name="download" size={14} /> Export
            </button>
          </div>

          <div className="table-scroll">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Shop</th>
                  <th>Mobile</th>
                  <th>State / District</th>
                  <th>{activeTab === 'import' ? 'Note' : 'Reason'}</th>
                </tr>
              </thead>
              <tbody>
                {(activeTab === 'import' ? willImport : skipped).slice(0, 80).map((row) => (
                  <tr key={`${row.rowNumber}-${row.phone ?? 'x'}`}>
                    <td className="muted">{row.rowNumber}</td>
                    <td>{row.shopName}</td>
                    <td className="mono">{displayPhone(row.phone)}</td>
                    <td>
                      <span className="cell-stack">
                        <strong>{row.district || '—'}</strong>
                        <span>{row.state || '—'}</span>
                      </span>
                    </td>
                    <td>
                      {activeTab === 'import' ? (
                        <span className={`badge badge-${row.status === 'opted_out' ? 'red' : 'green'}`}>
                          {row.status === 'opted_out' ? 'Opt-out preserved' : 'Ready · unknown consent'}
                        </span>
                      ) : (
                        <span className="reject-reason">{row.reason}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {(activeTab === 'import' ? willImport : skipped).length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty-cell">Nothing here yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {(activeTab === 'import' ? willImport : skipped).length > 80 && (
            <p className="table-note">
              Showing the first 80 rows. Export the list to review the rest.
            </p>
          )}
        </div>
      )}

      {step === 'done' && (
        <div className="done-step">
          <span className="done-icon"><Icon name="check" size={30} /></span>
          <h3>{num(importedCount)} contacts imported</h3>
          <p>
            They are tagged to their district and marked <strong>Unknown consent</strong>. Collect a
            “PRICE LIST” reply, QR scan or website opt-in before they can receive a broadcast.
          </p>
          <div className="done-stats">
            <div><span>File</span><strong>{fileName}</strong></div>
            <div>
              <span>Rows skipped</span>
              <strong>{num((finalSummary?.duplicate ?? 0) + (finalSummary?.existing ?? 0) + (finalSummary?.invalid ?? 0))}</strong>
            </div>
            <div><span>Opt-outs preserved</span><strong>{num(finalSummary?.optedOut ?? 0)}</strong></div>
          </div>
        </div>
      )}
    </Modal>
  );
}

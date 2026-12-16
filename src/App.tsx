import { useState } from 'react';
import { StoreProvider, useStore } from './store';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { UploadModal } from './components/UploadModal';
import { ComposeModal } from './components/ComposeModal';
import { DistrictModal } from './components/DistrictModal';
import { ChatDrawer, ChatView } from './components/ChatView';
import { Icon } from './components/Icon';
import { Overview } from './pages/Overview';
import { Contacts } from './pages/Contacts';
import { Campaigns } from './pages/Campaigns';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

type ComposePreset = { state: string; districts: string[]; productId?: string } | null;

function Shell() {
  const { page, toast, chatOpen, setChatOpen, unreadTotal } = useStore();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composePreset, setComposePreset] = useState<ComposePreset>(null);
  const [districtState, setDistrictState] = useState<string | null>(null);

  const openCompose = (preset: ComposePreset = null) => {
    setComposePreset(preset);
    setComposeOpen(true);
  };

  const closeCompose = () => {
    setComposeOpen(false);
    setComposePreset(null);
  };

  return (
    <div className="app">
      <Sidebar />

      <main className="main">
        <Topbar onUpload={() => setUploadOpen(true)} onCompose={() => openCompose(null)} />

        {page === 'overview' && (
          <Overview
            onOpenDistricts={setDistrictState}
            onCompose={openCompose}
            onUpload={() => setUploadOpen(true)}
          />
        )}
        {page === 'contacts' && <Contacts onUpload={() => setUploadOpen(true)} />}
        {page === 'campaigns' && <Campaigns onCompose={() => openCompose(null)} />}
        {page === 'analytics' && <Analytics />}
        {page === 'inbox' && (
          <div className="page">
            <div className="inbox-shell">
              <ChatView mode="page" />
            </div>
          </div>
        )}
        {page === 'settings' && <Settings />}
      </main>

      {!chatOpen && page !== 'inbox' && (
        <button
          className="chat-fab"
          onClick={() => setChatOpen(true)}
          aria-label="Open inbox chat"
        >
          <Icon name="chat" size={23} />
          {unreadTotal > 0 && <span className="fab-badge">{unreadTotal}</span>}
        </button>
      )}

      <ChatDrawer />

      {uploadOpen && <UploadModal onClose={() => setUploadOpen(false)} />}

      {composeOpen && <ComposeModal preset={composePreset} onClose={closeCompose} />}

      {districtState && (
        <DistrictModal
          state={districtState}
          onClose={() => setDistrictState(null)}
          onCompose={(preset) => openCompose(preset)}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.kind}`} key={toast.id}>
          <span className="toast-icon">
            <Icon name={toast.kind === 'success' ? 'check' : toast.kind === 'error' ? 'alert' : 'bell'} size={16} />
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Campaign, Contact, Conversation, Page } from './types';
import {
  SEED_CAMPAIGNS,
  SEED_CONVERSATIONS,
  buildSeedContacts,
} from './data/mock';

const PREFIX = 'wbp.v1.';
const COST_PER_MESSAGE = 0.8631 * 1.18;
const PAGE_IDS: Page[] = ['overview', 'contacts', 'campaigns', 'analytics', 'inbox', 'settings'];

function pageFromHash(): Page {
  const id = window.location.hash.replace(/^#\/?/, '').split('?')[0] as Page;
  return PAGE_IDS.includes(id) ? id : 'overview';
}

type ToastKind = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface Scope {
  state: string;
  district: string;
}

export interface QueueInput {
  name: string;
  template: string;
  state: string;
  districts: string[];
  recipients: Contact[];
  schedule: 'now' | 'later';
  productId?: string;
}

interface StoreValue {
  contacts: Contact[];
  campaigns: Campaign[];
  conversations: Conversation[];
  scope: Scope;
  scopedContacts: Contact[];
  page: Page;
  chatOpen: boolean;
  toast: Toast | null;
  unreadTotal: number;

  setPage: (page: Page) => void;
  setState: (state: string) => void;
  setDistrict: (district: string) => void;
  setChatOpen: (open: boolean) => void;
  notify: (message: string, kind?: ToastKind) => void;
  addContacts: (contacts: Contact[]) => void;
  queueCampaign: (input: QueueInput) => Campaign;
  sendReply: (conversationId: string, text: string) => void;
  markConversationRead: (conversationId: string) => void;
  optOutPhone: (phone: string) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    /* corrupted storage — fall back to seed */
  }
  return fallback;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState<Contact[]>(() =>
    load('contacts', buildSeedContacts()),
  );
  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    load('campaigns', SEED_CAMPAIGNS),
  );
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    load('conversations', SEED_CONVERSATIONS),
  );
  const [page, setPageState] = useState<Page>(() => pageFromHash());
  const [scope, setScope] = useState<Scope>({ state: 'all', district: 'all' });
  const [chatOpen, setChatOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + 'contacts', JSON.stringify(contacts));
    } catch {
      /* quota — demo only */
    }
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + 'campaigns', JSON.stringify(campaigns));
    } catch {
      /* ignore */
    }
  }, [campaigns]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + 'conversations', JSON.stringify(conversations));
    } catch {
      /* ignore */
    }
  }, [conversations]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message: string, kind: ToastKind = 'success') => {
    window.clearTimeout(toastTimer.current);
    const id = Date.now();
    setToast({ id, kind, message });
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3800);
  }, []);

  const setPage = useCallback((next: Page) => {
    setPageState(next);
    if (window.location.hash !== `#${next}`) {
      window.history.replaceState(null, '', `#${next}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setPageState(pageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setState = useCallback((state: string) => {
    setScope({ state, district: 'all' });
  }, []);

  const setDistrict = useCallback((district: string) => {
    setScope((current) => ({ ...current, district }));
  }, []);

  const scopedContacts = useMemo(() => {
    return contacts.filter((contact) => {
      if (scope.state !== 'all' && contact.state !== scope.state) return false;
      if (scope.district !== 'all' && contact.district !== scope.district) return false;
      return true;
    });
  }, [contacts, scope]);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, conversation) => sum + conversation.unread, 0),
    [conversations],
  );

  const addContacts = useCallback((incoming: Contact[]) => {
    setContacts((current) => {
      const existing = new Set(current.map((contact) => contact.phone));
      const fresh = incoming.filter((contact) => !existing.has(contact.phone));
      return [...fresh, ...current];
    });
  }, []);

  const queueCampaign = useCallback((input: QueueInput): Campaign => {
    const sentNow = input.schedule === 'now';
    const campaign: Campaign = {
      id: `camp_${Date.now()}`,
      name: input.name,
      template: input.template,
      state: input.state,
      districts: input.districts,
      status: sentNow ? 'sending' : 'scheduled',
      createdAt: new Date().toISOString(),
      audience: input.recipients.length,
      sent: sentNow ? input.recipients.length : 0,
      delivered: 0,
      read: 0,
      replied: 0,
      failed: 0,
      cost: sentNow ? input.recipients.length * COST_PER_MESSAGE : 0,
      productId: input.productId,
    };

    setCampaigns((current) => [campaign, ...current]);

    if (sentNow) {
      const phones = new Set(input.recipients.map((contact) => contact.phone));
      setContacts((current) =>
        current.map((contact) =>
          phones.has(contact.phone) && contact.lastStatus === 'none'
            ? { ...contact, lastStatus: 'sent', updatedAt: new Date().toISOString() }
            : contact,
        ),
      );
    }

    return campaign;
  }, []);

  const sendReply = useCallback((conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;
        const now = new Date().toISOString();
        return {
          ...conversation,
          lastAt: now,
          unread: 0,
          messages: [
            ...conversation.messages,
            {
              id: `m_${Date.now()}`,
              direction: 'out' as const,
              text: trimmed,
              at: now,
              status: 'sent' as const,
            },
          ],
        };
      }),
    );
  }, []);

  const markConversationRead = useCallback((conversationId: string) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId && conversation.unread > 0
          ? { ...conversation, unread: 0 }
          : conversation,
      ),
    );
  }, []);

  const optOutPhone = useCallback((phone: string) => {
    setContacts((current) =>
      current.map((contact) =>
        contact.phone === phone ? { ...contact, optIn: 'opted_out' } : contact,
      ),
    );
  }, []);

  const resetDemo = useCallback(() => {
    setContacts(buildSeedContacts());
    setCampaigns(SEED_CAMPAIGNS);
    setConversations(SEED_CONVERSATIONS);
    setScope({ state: 'all', district: 'all' });
  }, []);

  const value: StoreValue = {
    contacts,
    campaigns,
    conversations,
    scope,
    scopedContacts,
    page,
    chatOpen,
    toast,
    unreadTotal,
    setPage,
    setState,
    setDistrict,
    setChatOpen,
    notify,
    addContacts,
    queueCampaign,
    sendReply,
    markConversationRead,
    optOutPhone,
    resetDemo,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside StoreProvider');
  return value;
}

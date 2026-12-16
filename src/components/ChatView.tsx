import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { Icon } from './Icon';
import { clockTime, initials, timeAgo } from '../lib/format';

interface ChatViewProps {
  mode: 'page' | 'drawer';
}

const QUICK_REPLIES = ['Share the rate list', 'Confirm the order', 'Ask for GST number'];

export function ChatView({ mode }: ChatViewProps) {
  const {
    conversations,
    sendReply,
    markConversationRead,
    optOutPhone,
    setPage,
    setChatOpen,
    notify,
  } = useStore();

  const [activeId, setActiveId] = useState<string | null>(() => {
    if (mode !== 'page') return null;
    // On phones the list is the landing screen; desktop shows list + thread together.
    if (typeof window !== 'undefined' && window.innerWidth <= 680) return null;
    return conversations[0]?.id ?? null;
  });
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const sorted = useMemo(
    () =>
      [...conversations].sort(
        (a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime(),
      ),
    [conversations],
  );

  const filtered = sorted.filter((conversation) => {
    if (filter === 'unread' && conversation.unread === 0) return false;
    const haystack = `${conversation.contactName} ${conversation.shopName} ${conversation.district}`.toLowerCase();
    return haystack.includes(search.toLowerCase());
  });

  const active = conversations.find((conversation) => conversation.id === activeId) ?? null;
  const lastMessage = active?.messages[active.messages.length - 1];

  useEffect(() => {
    if (activeId) markConversationRead(activeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [activeId, lastMessage?.id]);

  const send = () => {
    if (!active || !draft.trim()) return;
    sendReply(active.id, draft);
    setDraft('');
  };

  const openContact = () => {
    setPage('contacts');
    setChatOpen(false);
  };

  return (
    <div
      className={`chat ${
        mode === 'drawer'
          ? `chat-drawer-body${active ? ' has-active' : ''}`
          : `chat-page${active ? ' has-active' : ''}`
      }`}
    >
      <div className={`conv-pane${active && mode === 'drawer' ? ' hidden' : ''}`}>
        <div className="conv-toolbar">
          <span className="input-with-icon grow">
            <Icon name="search" size={15} />
            <input
              className="text-input"
              placeholder="Search shop or district"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </span>
        </div>
        <div className="conv-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            All <span>{conversations.length}</span>
          </button>
          <button className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>
            Unread{' '}
            <span>{conversations.filter((conversation) => conversation.unread > 0).length}</span>
          </button>
        </div>

        <div className="conv-list">
          {filtered.map((conversation) => {
            const last = conversation.messages[conversation.messages.length - 1];
            return (
              <button
                key={conversation.id}
                className={`conv-item${conversation.id === activeId ? ' active' : ''}`}
                onClick={() => {
                  setActiveId(conversation.id);
                  markConversationRead(conversation.id);
                }}
              >
                <span className="conv-avatar">{initials(conversation.contactName)}</span>
                <span className="conv-main">
                  <span className="conv-top">
                    <strong>{conversation.shopName}</strong>
                    <em>{timeAgo(conversation.lastAt)}</em>
                  </span>
                  <span className="conv-sub">
                    {conversation.contactName} · {conversation.district}
                  </span>
                  <span className="conv-preview">
                    {last?.direction === 'out' && <Icon name="check" size={12} />}
                    {last?.text}
                  </span>
                </span>
                {conversation.unread > 0 && (
                  <span className="unread-badge">{conversation.unread}</span>
                )}
              </button>
            );
          })}
          {!filtered.length && <p className="empty-note">No conversations match.</p>}
        </div>
      </div>

      <div className="thread-pane">
        {active ? (
          <>
            <header className="thread-head">
              {mode === 'drawer' ? (
                <button
                  className="icon-btn"
                  onClick={() => setActiveId(null)}
                  aria-label="Back to conversations"
                >
                  <Icon name="arrowLeft" size={18} />
                </button>
              ) : (
                <button
                  className="icon-btn mobile-back"
                  onClick={() => setActiveId(null)}
                  aria-label="Back to conversations"
                >
                  <Icon name="arrowLeft" size={18} />
                </button>
              )}
              <span className="conv-avatar">{initials(active.contactName)}</span>
              <div className="thread-id">
                <strong>{active.contactName}</strong>
                <span>
                  {active.shopName} · {active.district}, {active.state}
                </span>
              </div>
              <div className="thread-actions">
                <button className="icon-btn" title="View contact" onClick={openContact}>
                  <Icon name="users" size={17} />
                </button>
                <button
                  className="icon-btn"
                  title="Mark opted out"
                  onClick={() => {
                    if (window.confirm(`Mark ${active.contactName} as opted out?`)) {
                      optOutPhone(active.phone);
                      notify(`${active.shopName} marked opted out`, 'info');
                    }
                  }}
                >
                  <Icon name="shield" size={17} />
                </button>
              </div>
            </header>

            <div className="thread-tags">
              {active.tags.map((tag) => (
                <span key={tag} className="tag">{tag}</span>
              ))}
              <span className="tag tag-muted">{active.phone.replace(/^91/, '+91 ')}</span>
            </div>

            <div className="thread-scroll" ref={scrollRef}>
              <div className="chat-day">Today</div>
              {active.messages.map((message) => (
                <div
                  key={message.id}
                  className={`bubble-row ${message.direction === 'in' ? 'in' : 'out'}`}
                >
                  <div className="bubble">
                    <p>{message.text}</p>
                    <span className="bubble-meta">
                      {clockTime(message.at)}
                      {message.direction === 'out' && (
                        <span className={`ticks ${message.status ?? 'sent'}`}>
                          <Icon name="check" size={12} />
                          <Icon name="check" size={12} />
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="quick-replies">
              {QUICK_REPLIES.map((reply) => (
                <button key={reply} onClick={() => setDraft(reply)}>
                  {reply}
                </button>
              ))}
            </div>

            <div className="composer">
              <textarea
                rows={1}
                value={draft}
                placeholder="Reply as Evaara support…"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    send();
                  }
                }}
              />
              <button className="send-btn" onClick={send} disabled={!draft.trim()} aria-label="Send reply">
                <Icon name="send" size={18} />
              </button>
            </div>
          </>
        ) : (
          <div className="thread-empty">
            <span className="thread-empty-icon">
              <Icon name="chat" size={26} />
            </span>
            <strong>Select a conversation</strong>
            <p>Pick a shop on the left to read the thread and reply.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ChatDrawer() {
  const { chatOpen, setChatOpen, unreadTotal, conversations, setPage } = useStore();
  if (!chatOpen) return null;

  return (
    <div className="chat-drawer">
      <header className="chat-drawer-head">
        <div>
          <h3>Inbox</h3>
          <span>
            {unreadTotal} unread · {conversations.length} conversations
          </span>
        </div>
        <div className="chat-drawer-actions">
          <button
            className="icon-btn"
            title="Open full inbox"
            onClick={() => {
              setPage('inbox');
              setChatOpen(false);
            }}
          >
            <Icon name="arrowRight" size={18} />
          </button>
          <button className="icon-btn" onClick={() => setChatOpen(false)} aria-label="Close chat">
            <Icon name="x" size={18} />
          </button>
        </div>
      </header>
      <ChatView mode="drawer" />
    </div>
  );
}

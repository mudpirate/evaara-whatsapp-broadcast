import { useStore } from '../store';
import type { Page } from '../types';
import { num } from '../lib/format';
import { Icon } from './Icon';

interface NavItem {
  id: Page;
  label: string;
  icon: string;
  badge?: number;
}

export function Sidebar() {
  const { page, setPage, unreadTotal } = useStore();

  const workspace: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: 'grid' },
    { id: 'contacts', label: 'Contacts', icon: 'users' },
    { id: 'campaigns', label: 'Campaigns', icon: 'megaphone' },
    { id: 'analytics', label: 'Analytics', icon: 'chart' },
    { id: 'inbox', label: 'Inbox', icon: 'chat', badge: unreadTotal },
  ];

  const system: NavItem[] = [{ id: 'settings', label: 'Settings', icon: 'settings' }];

  const renderItem = (item: NavItem) => (
    <button
      key={item.id}
      type="button"
      className={`nav-item${page === item.id ? ' active' : ''}`}
      onClick={() => setPage(item.id)}
    >
      <Icon name={item.icon} size={18} />
      <span>{item.label}</span>
      {item.badge !== undefined && item.badge > 0 && (
        <span className="nav-badge">{item.badge > 99 ? '99+' : num(item.badge)}</span>
      )}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <Icon name="whatsapp" size={22} />
        </span>
        <div className="brand-text">
          <strong>Broadcast Studio</strong>
          <span>Meta Cloud API</span>
        </div>
      </div>

      <nav className="nav">
        <p className="nav-section">Workspace</p>
        {workspace.map(renderItem)}
        <p className="nav-section">System</p>
        {system.map(renderItem)}
      </nav>

      <div className="sidebar-footer">
        <div className="quality-card">
          <div className="quality-head">
            <span className="quality-dot" />
            <span>Quality rating</span>
            <strong>Green</strong>
          </div>
          <p>Messaging limit · 2,000 / 24h</p>
          <div className="meter">
            <span style={{ width: '82%' }} />
          </div>
          <p className="quality-note">1,640 unique recipients used today</p>
        </div>
        <div className="account">
          <span className="account-avatar">SM</span>
          <div>
            <strong>Shree Mobile</strong>
            <span>+91 90000 00000</span>
          </div>
          <Icon name="dots" size={16} />
        </div>
      </div>
    </aside>
  );
}

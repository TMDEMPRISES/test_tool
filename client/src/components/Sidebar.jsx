import { NavLink, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api from '../api/axios';

function Sidebar() {
  const location = useLocation();
  const [collectionCount, setCollectionCount] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);

  useEffect(() => {
    loadCounts();
  }, [location.pathname]);

  const loadCounts = async () => {
    try {
      const [colRes, histRes] = await Promise.all([
        api.get('/collections'),
        api.get('/history?limit=1'),
      ]);
      setCollectionCount(colRes.data.length);
      setHistoryCount(histRes.data.pagination?.total || 0);
    } catch {
      // Silently fail
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <div>
            <div className="sidebar-logo-text">DevTools Hub</div>
            <div className="sidebar-logo-sub">API Adapter</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-title">General</div>
        
        <NavLink
          to="/dashboard"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-item-icon">📊</span>
          Dashboard
        </NavLink>

        <NavLink
          to="/request"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-item-icon">🚀</span>
          Request Builder
        </NavLink>

        <div className="sidebar-section-title">Manage</div>

        <NavLink
          to="/collections"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-item-icon">📁</span>
          Collections
          {collectionCount > 0 && (
            <span className="nav-item-badge">{collectionCount}</span>
          )}
        </NavLink>

        <NavLink
          to="/history"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-item-icon">📜</span>
          History
          {historyCount > 0 && (
            <span className="nav-item-badge">{historyCount > 99 ? '99+' : historyCount}</span>
          )}
        </NavLink>
      </nav>

      <div style={{ padding: 'var(--space-lg)', borderTop: '1px solid var(--border-primary)' }}>
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', textAlign: 'center' }}>
          Universal API Adapter v1.0
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;

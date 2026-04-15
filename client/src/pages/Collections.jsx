import { useState, useEffect } from 'react';
import api from '../api/axios';
import RateLimitBadge from '../components/RateLimitBadge';

const COLOR_OPTIONS = [
  '#58a6ff', '#3fb950', '#f85149', '#d29922', '#bc8cff',
  '#f0883e', '#39d2c0', '#f778ba', '#8b949e', '#79c0ff',
];

function Collections() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    baseUrl: '',
    description: '',
    color: '#58a6ff',
    rateLimit: { maxRequests: 60, windowMs: 60000 },
    retryConfig: { maxRetries: 3, strategy: 'exponential', delayMs: 1000 },
  });

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      const res = await api.get('/collections');
      setCollections(res.data);
    } catch (err) {
      console.error('Failed to load collections:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: '',
      baseUrl: '',
      description: '',
      color: '#58a6ff',
      rateLimit: { maxRequests: 60, windowMs: 60000 },
      retryConfig: { maxRetries: 3, strategy: 'exponential', delayMs: 1000 },
    });
    setShowModal(true);
  };

  const openEditModal = (col) => {
    setEditingId(col._id);
    setForm({
      name: col.name,
      baseUrl: col.baseUrl,
      description: col.description || '',
      color: col.color || '#58a6ff',
      rateLimit: col.rateLimit || { maxRequests: 60, windowMs: 60000 },
      retryConfig: col.retryConfig || { maxRetries: 3, strategy: 'exponential', delayMs: 1000 },
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await api.put(`/collections/${editingId}`, form);
      } else {
        await api.post('/collections', form);
      }
      setShowModal(false);
      loadCollections();
    } catch (err) {
      console.error('Failed to save collection:', err);
      alert('Failed to save: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete collection "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/collections/${id}`);
      loadCollections();
    } catch (err) {
      console.error('Failed to delete collection:', err);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner"></div></div>;
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">API Collections</h1>
          <p className="page-subtitle">Manage your API configurations, rate limits, and retry policies</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + New Collection
        </button>
      </div>

      {collections.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-title">No collections yet</div>
            <div className="empty-state-text">
              Create your first API collection to organize endpoints, configure rate limits, and enable automatic retries.
            </div>
            <button className="btn btn-primary" style={{ marginTop: 'var(--space-lg)' }} onClick={openCreateModal}>
              + Create Collection
            </button>
          </div>
        </div>
      ) : (
        <div className="collections-grid">
          {collections.map(col => (
            <div
              key={col._id}
              className="collection-card"
              style={{ '--card-color': col.color }}
              onClick={() => openEditModal(col)}
            >
              <div className="collection-card-header">
                <div>
                  <div className="collection-name">{col.name}</div>
                  <div className="collection-url">{col.baseUrl}</div>
                </div>
                <button
                  className="btn-icon"
                  onClick={(e) => { e.stopPropagation(); handleDelete(col._id, col.name); }}
                  title="Delete"
                  style={{ color: 'var(--accent-red)' }}
                >
                  🗑
                </button>
              </div>

              {col.description && (
                <div className="collection-desc">{col.description}</div>
              )}

              <div className="collection-footer">
                <div className="collection-tag">
                  🔄 {col.retryConfig?.maxRetries || 0} retries
                </div>
                <div className="collection-tag">
                  ⏱ {col.retryConfig?.strategy || 'exponential'}
                </div>
                <div style={{ marginLeft: 'auto' }}>
                  <RateLimitBadge status={col.rateLimitStatus} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? 'Edit Collection' : 'New Collection'}
              </h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. GitHub API"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Base URL *</label>
                <input
                  type="text"
                  className="input input-mono"
                  placeholder="e.g. https://api.github.com"
                  value={form.baseUrl}
                  onChange={e => setForm({ ...form, baseUrl: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Short description"
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Color</label>
                <div className="color-options">
                  {COLOR_OPTIONS.map(color => (
                    <div
                      key={color}
                      className={`color-option ${form.color === color ? 'selected' : ''}`}
                      style={{ background: color }}
                      onClick={() => setForm({ ...form, color })}
                    />
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-lg)' }}>
                <div className="form-group">
                  <label className="form-label">Rate Limit (requests)</label>
                  <input
                    type="number"
                    className="input"
                    value={form.rateLimit.maxRequests}
                    onChange={e => setForm({
                      ...form,
                      rateLimit: { ...form.rateLimit, maxRequests: parseInt(e.target.value) || 60 }
                    })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Window (ms)</label>
                  <input
                    type="number"
                    className="input"
                    value={form.rateLimit.windowMs}
                    onChange={e => setForm({
                      ...form,
                      rateLimit: { ...form.rateLimit, windowMs: parseInt(e.target.value) || 60000 }
                    })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-lg)' }}>
                <div className="form-group">
                  <label className="form-label">Max Retries</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    max="10"
                    value={form.retryConfig.maxRetries}
                    onChange={e => setForm({
                      ...form,
                      retryConfig: { ...form.retryConfig, maxRetries: parseInt(e.target.value) || 0 }
                    })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Strategy</label>
                  <select
                    className="select"
                    value={form.retryConfig.strategy}
                    onChange={e => setForm({
                      ...form,
                      retryConfig: { ...form.retryConfig, strategy: e.target.value }
                    })}
                    style={{ width: '100%' }}
                  >
                    <option value="exponential">Exponential</option>
                    <option value="fixed">Fixed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Delay (ms)</label>
                  <input
                    type="number"
                    className="input"
                    value={form.retryConfig.delayMs}
                    onChange={e => setForm({
                      ...form,
                      retryConfig: { ...form.retryConfig, delayMs: parseInt(e.target.value) || 1000 }
                    })}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={!form.name.trim() || !form.baseUrl.trim()}
              >
                {editingId ? 'Save Changes' : 'Create Collection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Collections;

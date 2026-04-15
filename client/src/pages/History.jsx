import { useState, useEffect } from 'react';
import api from '../api/axios';
import HistoryItem from '../components/HistoryItem';

function History() {
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [filters, setFilters] = useState({
    method: '',
    success: '',
  });

  useEffect(() => {
    loadHistory();
  }, [pagination.page, filters]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', pagination.page);
      params.set('limit', 30);
      if (filters.method) params.set('method', filters.method);
      if (filters.success !== '') params.set('success', filters.success);

      const res = await api.get(`/history?${params.toString()}`);
      setHistory(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    if (!confirm('Clear all request history? This cannot be undone.')) return;
    try {
      await api.delete('/history');
      setHistory([]);
      setPagination({ total: 0, page: 1, pages: 1 });
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  };

  const deleteItem = async (id) => {
    try {
      await api.delete(`/history/${id}`);
      setHistory(history.filter(h => h._id !== id));
      setSelectedItem(null);
      setPagination(prev => ({ ...prev, total: prev.total - 1 }));
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  };

  const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

  const formatJson = (data) => {
    try {
      if (typeof data === 'string') return data;
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Request History</h1>
          <p className="page-subtitle">{pagination.total} requests recorded</p>
        </div>
        {history.length > 0 && (
          <button className="btn btn-danger btn-sm" onClick={clearHistory}>
            🗑 Clear All
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Filter:
        </span>
        <button
          className={`filter-chip ${filters.method === '' ? 'active' : ''}`}
          onClick={() => setFilters({ ...filters, method: '' })}
        >
          All
        </button>
        {methods.map(m => (
          <button
            key={m}
            className={`filter-chip ${filters.method === m ? 'active' : ''}`}
            onClick={() => setFilters({ ...filters, method: filters.method === m ? '' : m })}
          >
            {m}
          </button>
        ))}

        <div style={{ borderLeft: '1px solid var(--border-primary)', height: '20px' }} />

        <button
          className={`filter-chip ${filters.success === 'true' ? 'active' : ''}`}
          onClick={() => setFilters({ ...filters, success: filters.success === 'true' ? '' : 'true' })}
          style={filters.success === 'true' ? { borderColor: 'var(--accent-green)', color: 'var(--accent-green)', background: 'rgba(63,185,80,0.1)' } : {}}
        >
          ✓ Success
        </button>
        <button
          className={`filter-chip ${filters.success === 'false' ? 'active' : ''}`}
          onClick={() => setFilters({ ...filters, success: filters.success === 'false' ? '' : 'false' })}
          style={filters.success === 'false' ? { borderColor: 'var(--accent-red)', color: 'var(--accent-red)', background: 'rgba(248,81,73,0.1)' } : {}}
        >
          ✕ Failed
        </button>
      </div>

      {/* History List */}
      {loading ? (
        <div className="loading-container"><div className="loading-spinner"></div></div>
      ) : history.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📜</div>
            <div className="empty-state-title">No history found</div>
            <div className="empty-state-text">
              {filters.method || filters.success !== ''
                ? 'Try adjusting your filters'
                : 'Send some requests to see them here'}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="history-list">
            {history.map(item => (
              <HistoryItem
                key={item._id}
                item={item}
                onClick={() => setSelectedItem(item)}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 'var(--space-md)',
              marginTop: 'var(--space-xl)',
            }}>
              <button
                className="btn btn-ghost btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
              >
                ← Prev
              </button>
              <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={pagination.page >= pagination.pages}
                onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail Panel */}
      {selectedItem && (
        <>
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 199
            }}
            onClick={() => setSelectedItem(null)}
          />
          <div className="detail-panel">
            <div className="detail-panel-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                <span className={`method-badge ${selectedItem.method}`}>{selectedItem.method}</span>
                <span style={{ fontSize: 'var(--font-size-base)', fontWeight: 600 }}>
                  Request Detail
                </span>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                <button 
                  className="btn-icon" 
                  onClick={() => deleteItem(selectedItem._id)}
                  title="Delete"
                  style={{ color: 'var(--accent-red)' }}
                >
                  🗑
                </button>
                <button className="btn-icon" onClick={() => setSelectedItem(null)}>✕</button>
              </div>
            </div>
            <div className="detail-panel-body">
              <div className="detail-section">
                <div className="detail-section-title">URL</div>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'var(--font-size-sm)',
                  wordBreak: 'break-all',
                  color: 'var(--accent-blue)',
                  padding: 'var(--space-md)',
                  background: 'var(--bg-primary)',
                  borderRadius: 'var(--radius-md)',
                }}>
                  {selectedItem.url}
                </div>
              </div>

              <div className="detail-section">
                <div className="detail-section-title">Response</div>
                <div style={{
                  display: 'flex', gap: 'var(--space-lg)', flexWrap: 'wrap',
                  marginBottom: 'var(--space-md)',
                }}>
                  <div className="response-meta">
                    Status: <span className="response-meta-value" style={{ marginLeft: 4 }}>
                      {selectedItem.responseStatus || 'ERR'}
                    </span>
                  </div>
                  <div className="response-meta">
                    Time: <span className="response-meta-value" style={{ marginLeft: 4 }}>
                      {selectedItem.responseTime}ms
                    </span>
                  </div>
                  {selectedItem.retryAttempts > 0 && (
                    <div className="retry-info">
                      🔄 {selectedItem.retryAttempts} retries
                    </div>
                  )}
                  {selectedItem.errorType && (
                    <div className="error-info">
                      ⚠ {selectedItem.errorType}
                    </div>
                  )}
                </div>
              </div>

              {selectedItem.requestHeaders && Object.keys(selectedItem.requestHeaders).length > 0 && (
                <div className="detail-section">
                  <div className="detail-section-title">Request Headers</div>
                  <pre style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--font-size-xs)',
                    padding: 'var(--space-md)',
                    background: 'var(--bg-primary)',
                    borderRadius: 'var(--radius-md)',
                    whiteSpace: 'pre-wrap',
                    maxHeight: '150px',
                    overflow: 'auto',
                  }}>
                    {formatJson(selectedItem.requestHeaders)}
                  </pre>
                </div>
              )}

              {selectedItem.requestBody && (
                <div className="detail-section">
                  <div className="detail-section-title">Request Body</div>
                  <pre style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--font-size-xs)',
                    padding: 'var(--space-md)',
                    background: 'var(--bg-primary)',
                    borderRadius: 'var(--radius-md)',
                    whiteSpace: 'pre-wrap',
                    maxHeight: '200px',
                    overflow: 'auto',
                  }}>
                    {formatJson(selectedItem.requestBody)}
                  </pre>
                </div>
              )}

              <div className="detail-section">
                <div className="detail-section-title">Response Body</div>
                <pre style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'var(--font-size-xs)',
                  padding: 'var(--space-md)',
                  background: 'var(--bg-primary)',
                  borderRadius: 'var(--radius-md)',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '300px',
                  overflow: 'auto',
                  wordBreak: 'break-word',
                }}>
                  {formatJson(selectedItem.responseBody)}
                </pre>
              </div>

              <div className="detail-section">
                <div className="detail-section-title">Metadata</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                  <div style={{ padding: '4px 0' }}>
                    <strong>Collection:</strong> {selectedItem.collectionName || 'Uncategorized'}
                  </div>
                  <div style={{ padding: '4px 0' }}>
                    <strong>Time:</strong> {new Date(selectedItem.createdAt).toLocaleString('vi-VN')}
                  </div>
                  <div style={{ padding: '4px 0' }}>
                    <strong>Success:</strong>{' '}
                    <span style={{ color: selectedItem.success ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                      {selectedItem.success ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default History;

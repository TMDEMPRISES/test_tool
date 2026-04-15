import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import StatsCard from '../components/StatsCard';
import HistoryItem from '../components/HistoryItem';

function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, colRes] = await Promise.all([
        api.get('/history/stats?days=7'),
        api.get('/collections'),
      ]);
      setStats(statsRes.data);
      setCollections(colRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const errorTotal = stats?.errorDistribution
    ? Object.values(stats.errorDistribution).reduce((a, b) => a + b, 0)
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your API activity in the last 7 days</p>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <StatsCard
          icon="🚀"
          label="Total Requests"
          value={stats?.totalRequests || 0}
          trend={`Last 7 days`}
          color="blue"
        />
        <StatsCard
          icon="✅"
          label="Success Rate"
          value={`${stats?.successRate || 0}%`}
          trend={`${stats?.successfulRequests || 0} successful`}
          color="green"
        />
        <StatsCard
          icon="⚡"
          label="Avg Response Time"
          value={`${stats?.avgResponseTime || 0}ms`}
          trend="Average latency"
          color="yellow"
        />
        <StatsCard
          icon="📁"
          label="Collections"
          value={collections.length}
          trend={`${collections.length} active`}
          color="purple"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-xl)' }}>
        {/* Error Distribution */}
        <div className="card">
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 600, marginBottom: 'var(--space-lg)' }}>
            Error Distribution
          </h3>
          {errorTotal > 0 ? (
            <div className="error-bars">
              {Object.entries(stats.errorDistribution).map(([type, count]) => (
                <div className="error-bar-row" key={type}>
                  <span className="error-bar-label">{type}</span>
                  <div className="error-bar-track">
                    <div
                      className={`error-bar-fill ${type}`}
                      style={{ width: `${(count / errorTotal) * 100}%` }}
                    />
                  </div>
                  <span className="error-bar-count">{count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon" style={{ fontSize: '32px' }}>🎉</div>
              <div className="empty-state-text">No errors recorded</div>
            </div>
          )}
        </div>

        {/* Method Distribution */}
        <div className="card">
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 600, marginBottom: 'var(--space-lg)' }}>
            Request Methods
          </h3>
          {stats?.methodDistribution && Object.keys(stats.methodDistribution).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              {Object.entries(stats.methodDistribution).map(([method, count]) => (
                <div key={method} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                  <span className={`method-badge ${method}`} style={{ minWidth: '70px', justifyContent: 'center' }}>
                    {method}
                  </span>
                  <div className="error-bar-track" style={{ flex: 1 }}>
                    <div
                      style={{
                        height: '100%',
                        borderRadius: 'var(--radius-full)',
                        width: `${(count / stats.totalRequests) * 100}%`,
                        background: `var(--method-${method.toLowerCase()}, var(--accent-blue))`,
                        transition: 'width 0.6s ease',
                      }}
                    />
                  </div>
                  <span className="error-bar-count">{count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon" style={{ fontSize: '32px' }}>📡</div>
              <div className="empty-state-text">No requests yet</div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div style={{ marginTop: 'var(--space-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 600 }}>Recent Activity</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/history')}>
            View All →
          </button>
        </div>

        {stats?.recentRequests && stats.recentRequests.length > 0 ? (
          <div className="history-list">
            {stats.recentRequests.map((item) => (
              <HistoryItem key={item._id} item={item} onClick={() => navigate('/history')} />
            ))}
          </div>
        ) : (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">🚀</div>
              <div className="empty-state-title">Get started</div>
              <div className="empty-state-text">
                Send your first API request using the Request Builder
              </div>
              <button
                className="btn btn-primary"
                style={{ marginTop: 'var(--space-lg)' }}
                onClick={() => navigate('/request')}
              >
                Open Request Builder
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;

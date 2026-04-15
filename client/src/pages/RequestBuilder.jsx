import { useState, useEffect } from 'react';
import api from '../api/axios';
import ResponseViewer from '../components/ResponseViewer';
import HeaderEditor from '../components/HeaderEditor';
import JsonEditor from '../components/JsonEditor';

function RequestBuilder() {
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState({});
  const [body, setBody] = useState(null);
  const [queryParams, setQueryParams] = useState({});
  const [collectionId, setCollectionId] = useState('');
  const [collections, setCollections] = useState([]);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('headers');

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      const res = await api.get('/collections');
      setCollections(res.data);
    } catch (err) {
      console.error('Failed to load collections:', err);
    }
  };

  // When collection changes, prepend baseUrl
  const handleCollectionChange = (e) => {
    const id = e.target.value;
    setCollectionId(id);
    if (id) {
      const col = collections.find(c => c._id === id);
      if (col && !url.startsWith(col.baseUrl)) {
        setUrl(col.baseUrl);
      }
    }
  };

  const sendRequest = async () => {
    if (!url.trim()) return;

    setLoading(true);
    setResponse(null);

    try {
      const res = await api.post('/proxy/send', {
        collectionId: collectionId || undefined,
        method,
        url: url.trim(),
        headers,
        body: ['POST', 'PUT', 'PATCH'].includes(method) ? body : undefined,
        queryParams,
      });
      setResponse(res.data);
    } catch (err) {
      if (err.response) {
        setResponse(err.response.data);
      } else {
        setResponse({
          success: false,
          status: 0,
          statusText: 'Network Error',
          data: { error: err.message },
          responseTime: 0,
          responseSize: 0,
          retryAttempts: 0,
          errorType: 'network',
          errorMessage: err.message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      sendRequest();
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Request Builder</h1>
        <p className="page-subtitle">Build and send HTTP requests through the Universal API Adapter</p>
      </div>

      {/* Collection Selector */}
      {collections.length > 0 && (
        <div style={{ marginBottom: 'var(--space-lg)' }}>
          <select
            className="select"
            value={collectionId}
            onChange={handleCollectionChange}
            style={{ minWidth: '250px' }}
          >
            <option value="">— No collection (direct request) —</option>
            {collections.map(col => (
              <option key={col._id} value={col._id}>
                {col.name} ({col.baseUrl})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Request Bar */}
      <div className="request-bar" onKeyDown={handleKeyDown}>
        <select
          className={`request-method-select ${method}`}
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="PATCH">PATCH</option>
          <option value="DELETE">DELETE</option>
          <option value="HEAD">HEAD</option>
          <option value="OPTIONS">OPTIONS</option>
        </select>

        <input
          type="text"
          className="request-url-input"
          placeholder="Enter request URL (e.g. https://api.example.com/data)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />

        <button
          className={`request-send-btn ${loading ? 'loading' : ''}`}
          onClick={sendRequest}
          disabled={loading || !url.trim()}
        >
          {loading ? 'Sending...' : '▶ Send'}
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'headers' ? 'active' : ''}`}
          onClick={() => setActiveTab('headers')}
        >
          Headers
        </button>
        <button
          className={`tab ${activeTab === 'params' ? 'active' : ''}`}
          onClick={() => setActiveTab('params')}
        >
          Query Params
        </button>
        {['POST', 'PUT', 'PATCH'].includes(method) && (
          <button
            className={`tab ${activeTab === 'body' ? 'active' : ''}`}
            onClick={() => setActiveTab('body')}
          >
            Body
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div style={{ marginBottom: 'var(--space-xl)' }}>
        {activeTab === 'headers' && (
          <HeaderEditor headers={headers} onChange={setHeaders} />
        )}
        {activeTab === 'params' && (
          <HeaderEditor headers={queryParams} onChange={setQueryParams} />
        )}
        {activeTab === 'body' && ['POST', 'PUT', 'PATCH'].includes(method) && (
          <JsonEditor value={body} onChange={setBody} />
        )}
      </div>

      {/* Response */}
      <ResponseViewer response={response} />

      {/* Rate Limit Info */}
      {response?.rateLimit && (
        <div style={{
          marginTop: 'var(--space-lg)',
          padding: 'var(--space-md) var(--space-lg)',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-lg)',
          fontSize: 'var(--font-size-sm)',
          color: 'var(--text-secondary)',
        }}>
          <span>Rate Limit:</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
            {response.rateLimit.remaining}/{response.rateLimit.total}
          </span>
          <span>remaining</span>
          {response.rateLimit.retryAfterMs > 0 && (
            <span style={{ color: 'var(--accent-red)' }}>
              ⏳ Retry after {Math.ceil(response.rateLimit.retryAfterMs / 1000)}s
            </span>
          )}
        </div>
      )}

      {/* Keyboard shortcut hint */}
      <div style={{
        marginTop: 'var(--space-lg)',
        textAlign: 'center',
        fontSize: 'var(--font-size-xs)',
        color: 'var(--text-tertiary)',
      }}>
        Press <kbd style={{
          padding: '2px 6px',
          background: 'var(--bg-tertiary)',
          borderRadius: '4px',
          border: '1px solid var(--border-primary)',
          fontFamily: 'var(--font-mono)',
        }}>Ctrl + Enter</kbd> to send request
      </div>
    </div>
  );
}

export default RequestBuilder;

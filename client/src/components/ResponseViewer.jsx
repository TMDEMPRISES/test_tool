/**
 * JSON Syntax Highlighting for response viewer
 */
function syntaxHighlight(json) {
  if (typeof json !== 'string') {
    try {
      json = JSON.stringify(json, null, 2);
    } catch {
      return String(json);
    }
  }

  // Escape HTML
  json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return json.replace(
    /("(\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'json-key';
        } else {
          cls = 'json-string';
        }
      } else if (/true|false/.test(match)) {
        cls = 'json-boolean';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

function getStatusClass(status) {
  if (status === 0) return 'network-error';
  if (status >= 200 && status < 300) return 'success';
  if (status >= 300 && status < 400) return 'redirect';
  if (status >= 400 && status < 500) return 'client-error';
  if (status >= 500) return 'server-error';
  return '';
}

function ResponseViewer({ response }) {
  if (!response) {
    return (
      <div className="response-panel">
        <div className="empty-state">
          <div className="empty-state-icon">📡</div>
          <div className="empty-state-title">No response yet</div>
          <div className="empty-state-text">
            Send a request to see the response here
          </div>
        </div>
      </div>
    );
  }

  const statusClass = getStatusClass(response.status);
  const formattedBody = response.data
    ? syntaxHighlight(response.data)
    : '<span class="json-null">No response body</span>';

  const copyResponse = () => {
    try {
      const text = typeof response.data === 'string'
        ? response.data
        : JSON.stringify(response.data, null, 2);
      navigator.clipboard.writeText(text);
    } catch { /* ignore */ }
  };

  return (
    <div className="response-panel">
      <div className="response-header">
        <span className={`status-badge ${statusClass}`}>
          <span className="status-dot"></span>
          {response.status || 'ERR'} {response.statusText}
        </span>

        <div className="response-meta">
          <span>⏱</span>
          <span className="response-meta-value">{response.responseTime}ms</span>
        </div>

        <div className="response-meta">
          <span>📦</span>
          <span className="response-meta-value">
            {response.responseSize > 1024
              ? `${(response.responseSize / 1024).toFixed(1)} KB`
              : `${response.responseSize} B`}
          </span>
        </div>

        {response.retryAttempts > 0 && (
          <div className="retry-info">
            🔄 {response.retryAttempts} retries
          </div>
        )}

        {response.errorType && (
          <div className="error-info">
            ⚠️ {response.errorType}: {response.errorMessage}
          </div>
        )}

        <button
          className="btn btn-ghost btn-sm"
          onClick={copyResponse}
          style={{ marginLeft: 'auto' }}
        >
          📋 Copy
        </button>
      </div>

      {/* Response Headers */}
      {response.headers && Object.keys(response.headers).length > 0 && (
        <details style={{ borderBottom: '1px solid var(--border-primary)' }}>
          <summary style={{
            padding: 'var(--space-md) var(--space-lg)',
            cursor: 'pointer',
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-secondary)',
            fontWeight: 500,
          }}>
            Response Headers ({Object.keys(response.headers).length})
          </summary>
          <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
            {Object.entries(response.headers).map(([key, value]) => (
              <div key={key} style={{
                display: 'flex',
                gap: 'var(--space-md)',
                padding: '4px 0',
                fontSize: 'var(--font-size-sm)',
                fontFamily: 'var(--font-mono)',
              }}>
                <span style={{ color: 'var(--accent-blue)', minWidth: '200px' }}>{key}:</span>
                <span style={{ color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{value}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      <div className="response-body">
        <pre dangerouslySetInnerHTML={{ __html: formattedBody }} />
      </div>
    </div>
  );
}

export default ResponseViewer;

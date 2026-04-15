function HistoryItem({ item, onClick }) {
  const getStatusClass = (status) => {
    if (status === 0) return 'network-error';
    if (status >= 200 && status < 300) return 'success';
    if (status >= 300 && status < 400) return 'redirect';
    if (status >= 400 && status < 500) return 'client-error';
    if (status >= 500) return 'server-error';
    return '';
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  const shortenUrl = (url) => {
    try {
      const u = new URL(url);
      return u.pathname + u.search;
    } catch {
      return url;
    }
  };

  return (
    <div className="history-item" onClick={() => onClick && onClick(item)}>
      <div className="history-item-method">
        <span className={`method-badge ${item.method}`}>{item.method}</span>
      </div>
      <div className="history-item-url" title={item.url}>
        {shortenUrl(item.url)}
      </div>
      <div className="history-item-status">
        <span className={`status-badge ${getStatusClass(item.responseStatus)}`}>
          <span className="status-dot"></span>
          {item.responseStatus || 'ERR'}
        </span>
      </div>
      <div className="history-item-time">
        {item.responseTime}ms
      </div>
      <div className="history-item-date">
        {formatDate(item.createdAt)}
      </div>
    </div>
  );
}

export default HistoryItem;

function RateLimitBadge({ status }) {
  if (!status) return null;

  const { used, remaining, total, percentage } = status;

  let level = 'ok';
  if (percentage >= 90) level = 'exceeded';
  else if (percentage >= 70) level = 'warning';

  return (
    <div className={`rate-limit-badge ${level}`}>
      <div className="rate-limit-bar">
        <div
          className={`rate-limit-bar-fill ${level}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <span>{remaining}/{total}</span>
    </div>
  );
}

export default RateLimitBadge;

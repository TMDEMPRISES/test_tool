import { useState, useEffect } from 'react';

function JsonEditor({ value, onChange }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (value && typeof value === 'object') {
      setText(JSON.stringify(value, null, 2));
    } else if (typeof value === 'string') {
      setText(value);
    }
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setText(val);

    if (!val.trim()) {
      setError(null);
      onChange(null);
      return;
    }

    try {
      const parsed = JSON.parse(val);
      setError(null);
      onChange(parsed);
    } catch (err) {
      setError(err.message);
      onChange(val); // Pass raw string if not valid JSON
    }
  };

  const formatJson = () => {
    try {
      const parsed = JSON.parse(text);
      const formatted = JSON.stringify(parsed, null, 2);
      setText(formatted);
      setError(null);
      onChange(parsed);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
        <span className="form-label" style={{ margin: 0 }}>Body (JSON)</span>
        <button className="btn btn-ghost btn-sm" onClick={formatJson}>
          ✨ Format
        </button>
      </div>
      <textarea
        className="input input-mono"
        value={text}
        onChange={handleChange}
        placeholder='{ "key": "value" }'
        rows={8}
        style={{
          borderColor: error ? 'var(--accent-red)' : undefined,
        }}
      />
      {error && (
        <div style={{
          fontSize: 'var(--font-size-xs)',
          color: 'var(--accent-red)',
          marginTop: 'var(--space-xs)',
          fontFamily: 'var(--font-mono)',
        }}>
          ⚠ {error}
        </div>
      )}
    </div>
  );
}

export default JsonEditor;

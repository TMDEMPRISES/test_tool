import { useState } from 'react';

function HeaderEditor({ headers, onChange }) {
  const [rows, setRows] = useState(() => {
    if (headers && Object.keys(headers).length > 0) {
      return Object.entries(headers).map(([key, value]) => ({ key, value }));
    }
    return [{ key: '', value: '' }];
  });

  const updateRows = (newRows) => {
    setRows(newRows);
    const headersObj = {};
    newRows.forEach(row => {
      if (row.key.trim()) {
        headersObj[row.key.trim()] = row.value;
      }
    });
    onChange(headersObj);
  };

  const updateRow = (index, field, value) => {
    const newRows = [...rows];
    newRows[index] = { ...newRows[index], [field]: value };
    updateRows(newRows);
  };

  const addRow = () => {
    updateRows([...rows, { key: '', value: '' }]);
  };

  const removeRow = (index) => {
    if (rows.length <= 1) {
      updateRows([{ key: '', value: '' }]);
      return;
    }
    const newRows = rows.filter((_, i) => i !== index);
    updateRows(newRows);
  };

  return (
    <div className="kv-editor">
      {rows.map((row, index) => (
        <div className="kv-row" key={index}>
          <input
            type="text"
            className="input input-mono"
            placeholder="Header name"
            value={row.key}
            onChange={(e) => updateRow(index, 'key', e.target.value)}
          />
          <input
            type="text"
            className="input input-mono"
            placeholder="Value"
            value={row.value}
            onChange={(e) => updateRow(index, 'value', e.target.value)}
          />
          <button
            className="btn-icon"
            onClick={() => removeRow(index)}
            title="Remove"
          >
            ✕
          </button>
        </div>
      ))}
      <button className="btn btn-ghost btn-sm" onClick={addRow}>
        + Add Header
      </button>
    </div>
  );
}

export default HeaderEditor;

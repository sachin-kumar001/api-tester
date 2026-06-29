import './KeyValueEditor.css'

function KeyValueEditor({ rows, onChange, keyPlaceholder = 'Key', valuePlaceholder = 'Value' }) {
  const updateRow = (index, field, value) => {
    const next = rows.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    )
    onChange(next)
  }

  const addRow = () => {
    onChange([...rows, { key: '', value: '', enabled: true }])
  }

  const removeRow = (index) => {
    if (rows.length === 1) {
      onChange([{ key: '', value: '', enabled: true }])
      return
    }
    onChange(rows.filter((_, i) => i !== index))
  }

  return (
    <div className="kv-editor">
      <div className="kv-header">
        <span className="kv-col-check" />
        <span className="kv-col-key">{keyPlaceholder}</span>
        <span className="kv-col-value">{valuePlaceholder}</span>
        <span className="kv-col-action" />
      </div>
      {rows.map((row, index) => (
        <div className="kv-row" key={index}>
          <label className="kv-col-check">
            <input
              type="checkbox"
              checked={row.enabled}
              onChange={(e) => updateRow(index, 'enabled', e.target.checked)}
            />
          </label>
          <input
            className="kv-col-key"
            type="text"
            placeholder={keyPlaceholder}
            value={row.key}
            onChange={(e) => updateRow(index, 'key', e.target.value)}
          />
          <input
            className="kv-col-value"
            type="text"
            placeholder={valuePlaceholder}
            value={row.value}
            onChange={(e) => updateRow(index, 'value', e.target.value)}
          />
          <button
            type="button"
            className="kv-remove"
            onClick={() => removeRow(index)}
            aria-label="Remove row"
          >
            ×
          </button>
        </div>
      ))}
      <button type="button" className="kv-add" onClick={addRow}>
        + Add row
      </button>
    </div>
  )
}

export default KeyValueEditor

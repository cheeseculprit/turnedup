import { cloneElement } from 'react';

export function Field({ id, label, hint, error, children }) {
  const note = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      {cloneElement(children, { 'aria-invalid': error ? true : undefined, 'aria-describedby': note })}
      {error ? <p className="error" id={note}>{error}</p> : hint && <p className="hint" id={note}>{hint}</p>}
    </div>
  );
}

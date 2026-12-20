import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, busy, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault();
    if (!busy) onClose();
  }}>
    <div className="dialog-header">
      <h2 id="dialog-title">{title}</h2>
      <button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={onClose}>
        <X size={20} />
      </button>
    </div>
    {children}
  </dialog>;
}

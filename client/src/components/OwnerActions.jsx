import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { useSession } from '../session.jsx';

export function OwnerActions({ item, onChange, onDelete }) {
  const { notify } = useSession();
  const [busy, setBusy] = useState(false);
  const dialog = useRef();
  const returned = item.status === 'returned';

  async function run(work) {
    setBusy(true);
    try { await work(); } catch (err) { notify(err.message); }
    setBusy(false);
  }
  const toggle = () => run(async () => {
    const d = await api(`/items/${item.id}/status`, { method: 'PATCH', body: { status: returned ? 'open' : 'returned' } });
    onChange(d.item);
    notify(returned ? 'Your post is open again' : 'Marked as returned. Nice one!');
  });
  const remove = () => run(async () => {
    await api(`/items/${item.id}`, { method: 'DELETE' });
    dialog.current?.close();
    notify('Post deleted');
    onDelete(item);
  });

  return (
    <div className="row actions">
      <button type="button" className={returned ? 'btn plain' : 'btn'} onClick={toggle} disabled={busy}>{returned ? 'Open again' : 'Mark as returned'}</button>
      <Link className="btn plain" to={`/items/${item.id}/edit`}>Edit</Link>
      <button type="button" className="btn text" onClick={() => dialog.current.showModal()} disabled={busy}>Delete</button>
      <dialog ref={dialog} aria-label="Delete this post" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <div>
          <h2>Delete “{item.title}”?</h2>
          <p>It can’t be undone. If the item is back with its owner, mark it as returned instead.</p>
          <div className="row">
            <button type="button" className="btn danger" onClick={remove} disabled={busy}>Delete post</button>
            <button type="button" className="btn plain" onClick={() => dialog.current.close()}>Keep it</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

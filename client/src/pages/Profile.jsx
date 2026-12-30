import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, faceFrom } from '../api.js';
import { Icon } from '../components/Icon.jsx';
import { Picture } from '../components/ItemCard.jsx';
import { useSession } from '../session.jsx';

export default function Profile() {
  const { user, setUser, signOut, notify } = useSession();
  const [items, setItems] = useState();
  const [error, setError] = useState();
  const [tab, setTab] = useState('open');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/items/mine').then((d) => setItems(d.items), (e) => setError(e.message)); }, []);

  async function changePhoto(e) {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      setUser((await api('/auth/photo', { method: 'PUT', body: { photo: await faceFrom(file) } })).user);
      notify('Looking good');
    } catch (err) {
      notify(err.message);
    }
    setBusy(false);
  }

  const shown = items?.filter((i) => i.status === tab);
  const count = (status) => items?.filter((i) => i.status === status).length ?? 0;

  return (
    <div className="page">
      <header className="profile">
        <label className="face" data-busy={busy ? '' : undefined}>
          {user.photo ? <img src={user.photo} alt="" /> : <span aria-hidden="true">{[...user.name][0].toUpperCase()}</span>}
          <i><Icon name="camera" /></i>
          <span className="sr">Change profile photo</span>
          <input className="sr" type="file" accept="image/*" onChange={changePhoto} disabled={busy} />
        </label>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
        <div className="row">
          <Link className="btn" to="/post">Post</Link>
          <button type="button" className="btn soft" onClick={() => signOut().catch((e) => notify(e.message))}>Sign out</button>
        </div>
      </header>

      <div className="profile-tabs" role="group" aria-label="Your posts">
        {[['open', 'Active'], ['returned', 'Returned']].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{label} <small>{count(key)}</small></button>
        ))}
      </div>

      {error ? <p className="error" role="alert">{error}</p> : !items ? <p className="wait">Loading</p> : shown.length === 0 ? (
        <div className="empty"><p>{tab === 'open' ? 'Nothing here yet. Items you post will show up here.' : 'Items you mark as returned will show up here.'}</p></div>
      ) : (
        <div className="pins">
          {shown.map((item) => (
            <Link key={item.id} className="pin" to={`/items/${item.id}`}>
              <Picture item={item} />
              <b>{item.title}</b>
              <span>{item.type === 'lost' ? 'Lost' : 'Found'}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, faceFrom } from '../api.js';
import { Icon } from '../components/Icon.jsx';
import { Posts } from '../components/Posts.jsx';
import { useSession } from '../session.jsx';

export default function Profile() {
  const { user, setUser, signOut, notify } = useSession();
  const [items, setItems] = useState();
  const [error, setError] = useState();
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

      <Posts items={items} error={error} empty={{
        open: 'Nothing here yet. Items you post will show up here.',
        returned: 'Things you found and gave back will show up here.',
        recovered: 'Things you lost and got back will show up here.',
      }} />
    </div>
  );
}

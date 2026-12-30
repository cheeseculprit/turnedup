import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { Picture, TypeLabel } from '../components/ItemCard.jsx';
import { OwnerActions } from '../components/OwnerActions.jsx';
import { dayName } from '../format.js';
import { useSession } from '../session.jsx';

export default function Mine() {
  const { user, signOut, notify } = useSession();
  const [items, setItems] = useState();
  const [error, setError] = useState();
  useEffect(() => { api('/items/mine').then((d) => setItems(d.items), (e) => setError(e.message)); }, []);

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>My posts</h1><p>Signed in as {user.name}, {user.email}</p></div>
        <button type="button" className="btn plain" onClick={() => signOut().catch((e) => notify(e.message))}>Sign out</button>
      </div>
      {error ? <p className="error" role="alert">{error}</p> : !items ? <p className="wait">Loading</p> : items.length === 0 ? (
        <div className="empty"><h2>You haven’t posted anything</h2><p>Lost something, or picked something up?</p><Link className="btn" to="/post">Post an item</Link></div>
      ) : (
        <ul className="mine">
          {items.map((item) => (
            <li key={item.id}>
              <Picture item={item} />
              <div>
                <TypeLabel item={item} />
                <h2><Link to={`/items/${item.id}`}>{item.title}</Link></h2>
                <p>{item.location}, {dayName(item.date)}</p>
                <OwnerActions item={item}
                  onChange={(next) => setItems((all) => all.map((i) => (i.id === next.id ? next : i)))}
                  onDelete={() => setItems((all) => all.filter((i) => i.id !== item.id))} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

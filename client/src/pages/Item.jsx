import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { api } from '../api.js';
import { PersonLink } from '../components/Face.jsx';
import { Icon } from '../components/Icon.jsx';
import { ItemCard, Picture, TypeLabel } from '../components/ItemCard.jsx';
import { OwnerActions } from '../components/OwnerActions.jsx';
import { categoryName, dayName, didWhat } from '../format.js';
import { useSession } from '../session.jsx';

export default function Item() {
  const { id } = useParams();
  const { user, notify, openLogin } = useSession();
  const navigate = useNavigate();
  const { key } = useLocation();
  const [item, setItem] = useState();
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setItem(); setMatches([]); setError();
    api(`/items/${id}`, { signal: ctrl.signal }).then((d) => setItem(d.item), (e) => e.name !== 'AbortError' && setError(e.message));
    api(`/items/${id}/matches`, { signal: ctrl.signal }).then((d) => setMatches(d.items), () => {});
    return () => ctrl.abort();
  }, [id]);

  if (error) return <div className="empty page"><h1>{error}</h1><Link className="btn" to="/">Browse items</Link></div>;
  if (!item) return <p className="wait">Loading</p>;

  const lost = item.type === 'lost';
  const returned = item.status === 'returned';
  const mine = user?.id === item.ownerId;
  const first = item.ownerName.split(' ')[0];

  async function message() {
    if (!user) return openLogin();
    setBusy(true);
    try {
      const { chat } = await api('/chats', { method: 'POST', body: { itemId: id } });
      navigate(`/messages/${chat.id}`);
    } catch (e) {
      notify(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <button type="button" className="back" onClick={() => (key === 'default' ? navigate('/') : navigate(-1))}><Icon name="back" />Back</button>
      <article className="item">
        <Picture item={item} />
        <div className="item-text">
          <TypeLabel item={item} />
          <h1>{item.title}</h1>
          {item.description && <p className="description">{item.description}</p>}
          <dl>
            <div><dt>{lost ? 'Last seen' : 'Found at'}</dt><dd>{item.location}</dd></div>
            <div><dt>{lost ? 'Lost' : 'Found'}</dt><dd className="cap">{dayName(item.date)}</dd></div>
            <div><dt>Category</dt><dd>{categoryName[item.category]}</dd></div>
            <div><dt>{didWhat(item)}</dt><dd><PersonLink id={item.ownerId} name={item.ownerName} you="You" /></dd></div>
          </dl>
          {mine ? (
            <OwnerActions item={item} onChange={setItem} onDelete={() => navigate('/profile', { replace: true })} />
          ) : returned ? (
            <p className="note">This one is already back with its owner.</p>
          ) : (
            <>
              <button type="button" className="btn wide" onClick={message} disabled={busy}>
                <Icon name="chat" />{lost ? `I have this, message ${first}` : `This is mine, message ${first}`}
              </button>
              <p className="note">{lost
                ? 'Ask for a detail that isn’t in this post before you hand it over, and meet somewhere public.'
                : `${first} may ask for a detail that only the owner would know. Meet somewhere public on campus.`}</p>
            </>
          )}
        </div>
      </article>
      {matches.length > 0 && (
        <section className="matches">
          <h2>{lost ? 'Could it be one of these?' : 'Someone may be looking for it'}</h2>
          <div className="grid">{matches.map((m) => <ItemCard key={m.id} item={m} />)}</div>
        </section>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../api.js';
import { ItemCard } from '../components/ItemCard.jsx';

// Everyone's closed posts: found things given back, and lost things their owners have again.
const TABS = {
  returned: { name: 'Returned', type: 'found', empty: 'Found items that were given back will show up here.' },
  recovered: { name: 'Recovered', type: 'lost', empty: 'Lost items that people got back will show up here.' },
};

export default function Solved() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('show') === 'recovered' ? 'recovered' : 'returned';
  const [stats, setStats] = useState();
  useEffect(() => { api('/items/stats').then(setStats, () => {}); }, []);

  return (
    <div className="page solved">
      <h1>Solved</h1>
      <p>Items that made it back to their owners.</p>
      <div className="profile-tabs" role="group" aria-label="Show">
        {Object.entries(TABS).map(([key, { name }]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setParams({ show: key }, { replace: true })}>
            {name} {stats && <small>{stats[key]}</small>}
          </button>
        ))}
      </div>
      <List key={tab} {...TABS[tab]} />
    </div>
  );
}

function List({ type, empty }) {
  const [items, setItems] = useState();
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [error, setError] = useState();

  useEffect(() => {
    const ctrl = new AbortController();
    setError();
    api(`/items?status=returned&type=${type}&page=${page}`, { signal: ctrl.signal }).then(
      (d) => {
        setItems((old = []) => [...old, ...d.items.filter((i) => !old.some((o) => o.id === i.id))]);
        setMore(d.hasMore);
      },
      (err) => err.name !== 'AbortError' && setError(err.message),
    );
    return () => ctrl.abort();
  }, [type, page]);

  if (!items) return error ? <p className="error center" role="alert">{error}</p> : <p className="wait">Loading</p>;
  if (items.length === 0) return <div className="empty"><p>{empty}</p></div>;
  return (
    <>
      <div className="grid">{items.map((i) => <ItemCard key={i.id} item={i} />)}</div>
      {error && <p className="error center" role="alert">{error}</p>}
      {more && <button type="button" className="btn plain center" onClick={() => setPage(page + 1)}>Show more</button>}
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { Art } from '../components/Art.jsx';
import { Icon } from '../components/Icon.jsx';
import { ItemCard } from '../components/ItemCard.jsx';
import { Scene } from '../components/Scene.jsx';
import { CATEGORIES, categoryName } from '../format.js';

const TABS = [['', 'All'], ['lost', 'Lost'], ['found', 'Found'], ['returned', 'Returned']];

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [q, category, show] = ['q', 'category', 'show'].map((k) => params.get(k) ?? '');
  const [text, setText] = useState(q);
  const [list, setList] = useState({ items: null });
  const [stats, setStats] = useState();
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const set = (key, value) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true, preventScrollReset: true });

  // The address bar holds the filters, so a search can be shared or refreshed.
  useEffect(() => setText(q), [q]);
  useEffect(() => {
    if (text === q) return;
    const timer = setTimeout(() => set('q', text.trim() && text), 300);
    return () => clearTimeout(timer);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = (page) => {
    const search = new URLSearchParams({ page });
    if (q) search.set('q', q);
    if (category) search.set('category', category);
    if (show === 'returned') search.set('status', 'returned');
    else if (show) search.set('type', show);
    return `/items?${search}`;
  };
  const key = query(1);

  useEffect(() => { api('/items/stats').then(setStats, () => {}); }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    api(key, { signal: ctrl.signal }).then(
      (d) => setList({ ...d, key, page: 1 }),
      (err) => err.name !== 'AbortError' && setList({ items: [], error: err.message }),
    );
    return () => ctrl.abort();
  }, [key, attempt]);

  async function more() {
    setLoadingMore(true);
    try {
      const page = list.page + 1;
      const d = await api(query(page));
      setList((old) => {
        if (old.key !== key) return old;
        const seen = new Set(old.items.map((i) => i.id));
        return { ...d, key, page, items: [...old.items, ...d.items.filter((i) => !seen.has(i.id))] };
      });
    } catch (err) {
      setList((old) => ({ ...old, moreError: err.message }));
    }
    setLoadingMore(false);
  }

  const filtered = q || category || show;
  const count = { '': stats && stats.lost + stats.found, ...stats };

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Lost something on campus?</h1>
          <p>Search what’s been handed in, or post what you’re missing. Then chat right here to get it back.</p>
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); document.getElementById('results').scrollIntoView(); }}>
            <Icon name="search" />
            <input id="search" type="search" value={text} onChange={(e) => setText(e.target.value)} maxLength={100}
              placeholder="Keys, blue bottle, library" aria-label="Search items" enterKeyHint="search" />
          </form>
          <div className="row">
            <Link className="btn" to="/post?type=lost">I lost something</Link>
            <Link className="btn plain" to="/post?type=found">I found something</Link>
          </div>
        </div>
        <Scene />
        <div className="objects" role="group" aria-label="Filter by category">
          {CATEGORIES.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => set('category', category === id ? '' : id)}>
              <Art category={id} /><span>{name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="results" id="results">
        <div className="results-head">
          <div className="tabs" role="group" aria-label="Show">
            {TABS.map(([id, name]) => (
              <button key={id} type="button" aria-pressed={show === id} onClick={() => set('show', id)}>
                {name}{count[id] !== undefined && <small>{count[id]}</small>}
              </button>
            ))}
          </div>
          {category && (
            <button type="button" className="chip" onClick={() => set('category', '')}>
              {categoryName[category] ?? category}<Icon name="close" /><span className="sr">Remove filter</span>
            </button>
          )}
        </div>

        {list.error ? (
          <div className="empty" role="alert"><p>{list.error}</p><button type="button" className="btn" onClick={() => setAttempt(attempt + 1)}>Try again</button></div>
        ) : !list.items ? (
          <div className="grid" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <div key={i} className="card ghost" />)}</div>
        ) : list.items.length === 0 ? (
          <div className="empty">
            <h2>{filtered ? 'Nothing here matches yet' : 'Nothing has been posted yet'}</h2>
            <p>{filtered ? 'Post it, and whoever finds it can message you.' : 'Be the first. It takes under a minute.'}</p>
            <div className="row">
              <Link className="btn" to="/post">Post an item</Link>
              {filtered && <button type="button" className="btn plain" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
            </div>
          </div>
        ) : (
          <>
            <div className="grid" data-stale={list.key !== key ? '' : undefined}>{list.items.map((i) => <ItemCard key={i.id} item={i} />)}</div>
            {list.moreError && <p className="error center" role="alert">{list.moreError}</p>}
            {list.hasMore && <button type="button" className="btn plain center" onClick={more} disabled={loadingMore}>{loadingMore ? 'Loading' : 'Show more'}</button>}
          </>
        )}
      </section>
    </>
  );
}

import { useState } from 'react';
import { Link } from 'react-router';
import { stage } from '../format.js';
import { Picture } from './ItemCard.jsx';

const TABS = [['open', 'Active'], ['returned', 'Returned'], ['recovered', 'Recovered']];

// One person's posts, sorted into tabs. `empty` holds the words for each tab with nothing in it.
export function Posts({ items, error, empty }) {
  const [tab, setTab] = useState('open');
  const shown = items?.filter((i) => stage(i) === tab);
  const count = (key) => items?.filter((i) => stage(i) === key).length ?? 0;
  return (
    <>
      <div className="profile-tabs" role="group" aria-label="Posts">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{label} <small>{count(key)}</small></button>
        ))}
      </div>
      {error ? <p className="error" role="alert">{error}</p> : !items ? <p className="wait">Loading</p> : shown.length === 0 ? (
        <div className="empty"><p>{empty[tab]}</p></div>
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
    </>
  );
}

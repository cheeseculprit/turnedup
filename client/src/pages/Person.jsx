import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { api } from '../api.js';
import { Face } from '../components/Face.jsx';
import { Icon } from '../components/Icon.jsx';
import { Posts } from '../components/Posts.jsx';
import { useSession } from '../session.jsx';

// Someone else's profile: their photo, name and posts.
export default function Person() {
  const { id } = useParams();
  const { user } = useSession();
  if (user?.id === id) return <Navigate to="/profile" replace />;
  return <View key={id} id={id} />;
}

function View({ id }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const [person, setPerson] = useState();
  const [missing, setMissing] = useState();
  const [items, setItems] = useState();
  const [error, setError] = useState();

  useEffect(() => {
    const ctrl = new AbortController();
    const failed = (show) => (e) => e.name !== 'AbortError' && show(e.message);
    api(`/auth/people/${id}`, { signal: ctrl.signal }).then((d) => setPerson(d.person), failed(setMissing));
    api(`/items/by/${id}`, { signal: ctrl.signal }).then((d) => setItems(d.items), failed(setError));
    return () => ctrl.abort();
  }, [id]);

  if (missing) return <div className="empty page"><h1>{missing}</h1><Link className="btn" to="/">Browse items</Link></div>;
  if (!person) return <p className="wait">Loading</p>;
  const first = person.name.split(' ')[0];
  return (
    <div className="page">
      <button type="button" className="back" onClick={() => (key === 'default' ? navigate('/') : navigate(-1))}><Icon name="back" />Back</button>
      <header className="profile">
        <Face id={id} name={person.name} />
        <h1>{person.name}</h1>
      </header>
      <Posts items={items} error={error} empty={{
        open: `${first} has no active posts right now.`,
        returned: `Things ${first} found and gave back will show up here.`,
        recovered: `Things ${first} lost and got back will show up here.`,
      }} />
    </div>
  );
}

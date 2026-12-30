import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../session.jsx';

// A small round profile photo. The person's initial shows until it loads, or if they have none.
export function Face({ id, name }) {
  const { user } = useSession();
  const [missing, setMissing] = useState(false);
  const mine = user?.id === id;
  const src = mine ? user.photo : `/api/auth/photo/${id}`;
  return (
    <span className="mini-face" aria-hidden="true">
      {[...name][0].toUpperCase()}
      {src && (mine || !missing) && <img src={src} alt="" loading="lazy" onError={() => setMissing(true)} />}
    </span>
  );
}

// The photo and name together. Opens that person's profile, or your own page if it's you.
export function PersonLink({ id, name, before, you }) {
  const { user } = useSession();
  const mine = user?.id === id;
  return (
    <Link className="who" to={mine ? '/profile' : `/people/${id}`}>
      <Face id={id} name={name} /><span>{before} {mine ? you : name}</span>
    </Link>
  );
}

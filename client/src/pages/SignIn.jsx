import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { Art } from '../components/Art.jsx';
import { Field } from '../components/Field.jsx';
import { useSession } from '../session.jsx';

export default function SignIn() {
  const { user, setUser } = useSession();
  const [params] = useSearchParams();
  const [joining, setJoining] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Only ever go back to a page on this site.
  const wanted = params.get('next') ?? '/';
  const next = /^\/(?![/\\])/.test(wanted) ? wanted : '/';
  if (user) return <Navigate to={next} replace />;

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setErrors({});
    try {
      setUser((await api(joining ? '/auth/register' : '/auth/login', { method: 'POST', body })).user);
    } catch (err) {
      const known = Object.keys(err.fields);
      setErrors(known.length ? err.fields : { form: err.message });
      setBusy(false);
      document.getElementById(known[0])?.focus();
    }
  }

  return (
    <div className="signin">
      <div className="signin-art" aria-hidden="true">
        {['keys', 'bags', 'electronics', 'bottles', 'other', 'cards'].map((c) => <Art key={c} category={c} />)}
      </div>
      <div className="signin-form">
        <h1>{joining ? 'Create your account' : 'Welcome back'}</h1>
        <p>{joining ? 'You need one to post items and chat. Browsing is open to everyone.' : 'Sign in to post items and chat.'}</p>
        <form className="form" onSubmit={submit} noValidate key={joining ? 'join' : 'login'}>
          {joining && <Field id="name" label="Your name" hint="Shown on your posts and in chat." error={errors.name}><input id="name" name="name" autoComplete="name" maxLength={50} /></Field>}
          <Field id="email" label="Email" hint={joining ? 'Never shown to other people.' : undefined} error={errors.email}><input id="email" name="email" type="email" autoComplete="email" /></Field>
          <Field id="password" label="Password" hint={joining ? 'At least 8 characters.' : undefined} error={errors.password}>
            <input id="password" name="password" type="password" autoComplete={joining ? 'new-password' : 'current-password'} />
          </Field>
          {errors.form && <p className="error" role="alert">{errors.form}</p>}
          <button className="btn wide" disabled={busy}>{busy ? 'One moment' : joining ? 'Create account' : 'Sign in'}</button>
        </form>
        <p>{joining ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="link" onClick={() => { setJoining(!joining); setErrors({}); }}>{joining ? 'Sign in' : 'Create an account'}</button>
        </p>
      </div>
    </div>
  );
}

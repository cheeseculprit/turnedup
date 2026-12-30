import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api.js';
import { Art } from '../components/Art.jsx';
import { Field } from '../components/Field.jsx';
import { Icon } from '../components/Icon.jsx';
import { useSession } from '../session.jsx';

// Takes the props Field hands to its input, and adds a show/hide button inside the box.
function Password(props) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password">
      <input {...props} type={shown ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button type="button" aria-label={shown ? 'Hide password' : 'Show password'} title={shown ? 'Hide password' : 'Show password'} onClick={() => setShown(!shown)}>
        <Icon name={shown ? 'eye-off' : 'eye'} />
      </button>
    </div>
  );
}

// The sign-in window. `next` is where to go afterwards; without it, stay on this page.
export default function SignIn({ next }) {
  const { setUser, closeLogin } = useSession();
  const navigate = useNavigate();
  const dialog = useRef();
  const [joining, setJoining] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    dialog.current.showModal();
    // On phones, don't throw the keyboard up before they've seen the window.
    document.getElementById(matchMedia('(pointer: fine)').matches ? 'email' : 'signin-title').focus();
  }, []);

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setErrors({});
    try {
      const { user } = await api(joining ? '/auth/register' : '/auth/login', { method: 'POST', body });
      setUser(user);
      closeLogin();
      if (next) navigate(next);
    } catch (err) {
      const known = Object.keys(err.fields);
      setErrors(known.length ? err.fields : { form: err.message });
      setBusy(false);
      document.getElementById(known[0])?.focus();
    }
  }

  return (
    <dialog className="signin" ref={dialog} aria-labelledby="signin-title" onClose={closeLogin}
      onMouseDown={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
      <div className="signin-art" aria-hidden="true">
        {['keys', 'bags', 'electronics', 'bottles'].map((c) => <Art key={c} category={c} />)}
      </div>
      <div className="signin-form">
        <h1 id="signin-title" tabIndex={-1}>{joining ? 'Create your account' : 'Welcome back'}</h1>
        <p>{joining ? 'You need one to post items and chat. Browsing is open to everyone.' : 'Sign in to post items and chat.'}</p>
        <form className="form" onSubmit={submit} noValidate key={joining ? 'join' : 'login'}>
          {joining && <Field id="name" label="Your name" hint="Shown on your posts and in chat." error={errors.name}><input id="name" name="name" autoComplete="name" maxLength={50} /></Field>}
          <Field id="email" label="Email" hint={joining ? 'Never shown to other people.' : undefined} error={errors.email}><input id="email" name="email" type="email" autoComplete="email" /></Field>
          <Field id="password" label="Password" hint={joining ? 'At least 8 characters.' : undefined} error={errors.password}>
            <Password id="password" name="password" autoComplete={joining ? 'new-password' : 'current-password'} />
          </Field>
          {errors.form && <p className="error" role="alert">{errors.form}</p>}
          <button className="btn wide" disabled={busy}>{busy ? 'One moment' : joining ? 'Create account' : 'Sign in'}</button>
        </form>
        <p>{joining ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="link" onClick={() => { setJoining(!joining); setErrors({}); }}>{joining ? 'Sign in' : 'Create an account'}</button>
        </p>
      </div>
      <button type="button" className="signin-close" aria-label="Close" onClick={() => dialog.current.close()}><Icon name="close" /></button>
    </dialog>
  );
}

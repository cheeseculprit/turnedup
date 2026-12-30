import { useEffect, useRef } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router';
import { Icon } from './components/Icon.jsx';
import Browse from './pages/Browse.jsx';
import Item from './pages/Item.jsx';
import Messages from './pages/Messages.jsx';
import PostForm from './pages/PostForm.jsx';
import Person from './pages/Person.jsx';
import Profile from './pages/Profile.jsx';
import Solved from './pages/Solved.jsx';
import SignIn from './pages/SignIn.jsx';
import { ThemeButton } from './components/ThemeButton.jsx';
import { useSession } from './session.jsx';

// Shows the home page with the sign-in window over it, then carries on to `next`.
function AskLogin({ next }) {
  const { openLogin } = useSession();
  useEffect(() => { openLogin(next); }, [openLogin, next]);
  return <Navigate to="/" replace />;
}

// Old /signin links still work.
function SignInLink() {
  const { user } = useSession();
  const [params] = useSearchParams();
  // Only ever go back to a page on this site.
  const wanted = params.get('next') ?? '/';
  const next = /^\/(?![/\\])/.test(wanted) ? wanted : '/';
  if (user === undefined) return <p className="wait">Loading</p>;
  return user ? <Navigate to={next} replace /> : <AskLogin next={next} />;
}

function Private({ children }) {
  const { user } = useSession();
  const { pathname, search } = useLocation();
  const wasIn = useRef(false);
  useEffect(() => { if (user) wasIn.current = true; }, [user]);
  if (user === undefined) return <p className="wait">Loading</p>;
  if (!user && wasIn.current) return <Navigate to="/" replace />; // just signed out
  if (!user) return <AskLogin next={pathname + search} />;
  return children;
}

function Nav() {
  const { user, unread, openLogin } = useSession();
  if (user === undefined) return null;
  if (!user) {
    return (
      <nav className="nav" aria-label="Main" data-guest="">
        <button type="button" className="btn" aria-haspopup="dialog" onClick={() => openLogin()}><Icon name="person" />Sign in</button>
      </nav>
    );
  }
  const links = [
    ['/', 'Browse', 'search'],
    ['/post', 'Post', 'plus'],
    ['/solved', 'Solved', 'check'],
    ['/messages', 'Messages', 'chat'],
    ['/profile', 'Profile', 'person'],
  ];
  return (
    <nav className="nav" aria-label="Main">
      {links.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end={to === '/'}>
          <span className="nav-icon">
            {to === '/profile' && user.photo ? <img className="nav-face" src={user.photo} alt="" /> : <Icon name={icon} />}
            {to === '/messages' && unread > 0 && <b className="dot">{unread}<span className="sr"> unread</span></b>}
          </span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const { login } = useSession();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const inChat = /^\/messages\/./.test(pathname);
  return (
    <div className="app" data-chat={inChat ? '' : undefined}>
      <header className="top">
        <Link to="/" className="logo">
          <svg viewBox="8 6 48 52" width="22" height="24" aria-hidden="true">
            <path d="M20 6h24l12 14v32a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V20z" fill="#ffcb2e" /><circle cx="32" cy="19" r="5" fill="#201a33" />
            <path d="M21 40l8 8 15-17" fill="none" stroke="#201a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Turned Up
        </Link>
        <ThemeButton />
        <Nav />
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/items/:id" element={<Item />} />
          <Route path="/items/:id/edit" element={<Private><PostForm key="edit" /></Private>} />
          <Route path="/post" element={<Private><PostForm key="new" /></Private>} />
          <Route path="/solved" element={<Solved />} />
          <Route path="/people/:id" element={<Person />} />
          <Route path="/profile" element={<Private><Profile /></Private>} />
          <Route path="/messages/:id?" element={<Private><Messages /></Private>} />
          <Route path="/signin" element={<SignInLink />} />
          <Route path="*" element={(
            <div className="empty page"><h1>This page got lost too</h1><Link className="btn" to="/">Browse items</Link></div>
          )} />
        </Routes>
      </main>
      {login && <SignIn next={login.next} />}
    </div>
  );
}

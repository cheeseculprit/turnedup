import { useEffect } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { Icon } from './components/Icon.jsx';
import Browse from './pages/Browse.jsx';
import Item from './pages/Item.jsx';
import Messages from './pages/Messages.jsx';
import Mine from './pages/Mine.jsx';
import PostForm from './pages/PostForm.jsx';
import SignIn from './pages/SignIn.jsx';
import { useSession } from './session.jsx';

function Private({ children }) {
  const { user } = useSession();
  const { pathname, search } = useLocation();
  if (user === undefined) return <p className="wait">Loading</p>;
  if (!user) return <Navigate to={`/signin?next=${encodeURIComponent(pathname + search)}`} replace />;
  return children;
}

function Nav() {
  const { user, unread } = useSession();
  const links = [
    ['/', 'Browse', 'search'],
    ['/post', 'Post', 'plus'],
    ['/messages', 'Messages', 'chat'],
    user ? ['/mine', 'My posts', 'tag'] : ['/signin', 'Sign in', 'person'],
  ];
  return (
    <nav className="nav" aria-label="Main">
      {links.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end={to === '/'}>
          <span className="nav-icon">
            <Icon name={icon} />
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
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const inChat = /^\/messages\/./.test(pathname);
  return (
    <div className="app" data-chat={inChat ? '' : undefined}>
      <header className="top">
        <Link to="/" className="logo"><img src="/icon.svg" alt="" width="34" height="34" />Turned Up</Link>
        <Nav />
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/items/:id" element={<Item />} />
          <Route path="/items/:id/edit" element={<Private><PostForm key="edit" /></Private>} />
          <Route path="/post" element={<Private><PostForm key="new" /></Private>} />
          <Route path="/mine" element={<Private><Mine /></Private>} />
          <Route path="/messages/:id?" element={<Private><Messages /></Private>} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="*" element={(
            <div className="empty page"><h1>This page got lost too</h1><Link className="btn" to="/">Browse items</Link></div>
          )} />
        </Routes>
      </main>
    </div>
  );
}

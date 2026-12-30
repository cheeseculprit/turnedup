import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from './api.js';

const Session = createContext(null);
export const useSession = () => useContext(Session);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined while we check, null when signed out
  const [socket, setSocket] = useState(null);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState({ text: '', on: false });
  const [login, setLogin] = useState(null); // { next } while the sign-in window is open
  const timer = useRef();

  const notify = useCallback((text) => {
    clearTimeout(timer.current);
    setToast({ text, on: true });
    timer.current = setTimeout(() => setToast({ text, on: false }), 3500);
  }, []);

  useEffect(() => {
    api('/auth/me').then((d) => setUser(d.user), () => setUser(null));
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const live = io();
    const count = () => api('/chats').then(
      ({ chats }) => setUnread(chats.filter((c) => c.unread > 0).length), () => {},
    );
    live.on('connect', count);
    live.on('message', (m) => m.senderId !== userId && count());
    live.on('unread-changed', count);
    setSocket(live);
    return () => { live.close(); setSocket(null); setUnread(0); };
  }, [userId]);

  const openLogin = useCallback((next) => setLogin({ next }), []);
  const closeLogin = useCallback(() => setLogin(null), []);

  const value = useMemo(() => ({
    login, openLogin, closeLogin,
    user, setUser, socket, unread, notify,
    signOut: async () => { await api('/auth/logout', { method: 'POST' }); setUser(null); },
  }), [user, socket, unread, notify, login, openLogin, closeLogin]);

  return (
    <Session value={value}>
      {children}
      <div className="toast" role="status" data-on={toast.on ? '' : undefined}>{toast.text}</div>
    </Session>
  );
}

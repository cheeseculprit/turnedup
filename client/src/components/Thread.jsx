import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { dayName, localDay, time } from '../format.js';
import { useSession } from '../session.jsx';
import { Icon } from './Icon.jsx';
import { Picture, TypeLabel } from './ItemCard.jsx';

const merge = (a, b) => [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => (x.id < y.id ? -1 : 1));

export function Thread({ id }) {
  const { user, socket } = useSession();
  const [chat, setChat] = useState();
  const [item, setItem] = useState();
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);
  const log = useRef();
  const box = useRef();
  const atEnd = useRef(true);
  const keepFrom = useRef(null);
  const typedAt = useRef(0);

  const markRead = useCallback(() => {
    if (document.visibilityState === 'visible') api(`/chats/${id}/read`, { method: 'POST' }).catch(() => {});
  }, [id]);

  const load = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([api(`/chats/${id}`), api(`/chats/${id}/messages`)]);
      setChat(c.chat);
      // After a long time offline there could be a gap, so start again from the newest page.
      setMessages((old) => (m.messages.some((x) => old.some((o) => o.id === x.id)) ? merge(old, m.messages) : m.messages));
      setHasMore((had) => had || m.hasMore);
      setError();
      if (c.chat.unread) markRead();
      return c.chat;
    } catch (e) {
      setError(e.message);
    }
  }, [id, markRead]);

  useEffect(() => {
    // The post itself may have been edited, returned or deleted since the chat began.
    load().then((c) => c && api(`/items/${c.item.id}`).then((d) => setItem(d.item), (e) => e.status === 404 && setItem(null)));
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    let timer;
    const on = {
      message: (m) => {
        if (m.chatId !== id) return;
        setMessages((old) => merge(old, [m]));
        if (m.senderId !== user.id) { setTyping(false); markRead(); }
      },
      typing: (e) => {
        if (e.chatId !== id) return;
        setTyping(true);
        clearTimeout(timer);
        timer = setTimeout(() => setTyping(false), 3000);
      },
      read: (e) => e.chatId === id && setChat((c) => c && { ...c, otherReadAt: e.at }),
      presence: (e) => setChat((c) => (c?.other.id === e.userId ? { ...c, other: { ...c.other, online: e.online } } : c)),
      connect: load,
    };
    for (const [event, fn] of Object.entries(on)) socket.on(event, fn);
    document.addEventListener('visibilitychange', markRead);
    return () => {
      clearTimeout(timer);
      for (const [event, fn] of Object.entries(on)) socket.off(event, fn);
      document.removeEventListener('visibilitychange', markRead);
    };
  }, [socket, id, user.id, load, markRead]);

  // Follow new messages, but don't pull someone down while they read older ones.
  useLayoutEffect(() => {
    const el = log.current;
    if (!el) return;
    if (keepFrom.current !== null) {
      el.scrollTop = el.scrollHeight - keepFrom.current;
      keepFrom.current = null;
    } else if (atEnd.current) el.scrollTop = el.scrollHeight;
  }, [messages, typing, chat]);

  async function older() {
    try {
      const d = await api(`/chats/${id}/messages?before=${messages[0].id}`);
      keepFrom.current = log.current.scrollHeight - log.current.scrollTop;
      setMessages((old) => merge(d.messages, old));
      setHasMore(d.hasMore);
    } catch (e) { setError(e.message); }
  }

  async function send(e) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setText('');
    atEnd.current = true;
    try {
      const { message } = await api(`/chats/${id}/messages`, { method: 'POST', body: { text: body } });
      setMessages((old) => merge(old, [message]));
      setError();
    } catch (err) {
      setText((now) => now || body); // give the words back so nothing is lost
      setError(err.message);
    }
    setBusy(false);
    box.current?.focus();
  }

  function type(e) {
    setText(e.target.value);
    if (Date.now() - typedAt.current > 1500) {
      typedAt.current = Date.now();
      socket?.emit('typing', id);
    }
  }

  if (!chat) {
    return <div className="thread-none">{error ? <><p role="alert">{error}</p><Link className="btn" to="/messages">All messages</Link></> : <p>Loading</p>}</div>;
  }

  const shown = item ?? chat.item;
  const starters = chat.item.type === 'found'
    ? ['Hi, I think this is mine.', 'When can I pick it up?']
    : ['Hi, I think I have this.', 'Can you tell me something about it that isn’t in the post?'];
  const lastMine = messages.findLast((m) => m.senderId === user.id);
  const seen = lastMine && chat.otherReadAt && new Date(chat.otherReadAt) >= new Date(lastMine.at);

  return (
    <section className="thread" aria-label={`Conversation with ${chat.other.name}`}>
      <header>
        <Link to="/messages" className="back" aria-label="All messages"><Icon name="back" /></Link>
        <Picture item={shown} />
        <div>
          <h2>{chat.other.name}{chat.other.online && <small>Online</small>}</h2>
          {item === null ? <p className="clip">{shown.title} (post deleted)</p> : <Link className="clip" to={`/items/${shown.id}`}>{shown.title}</Link>}
        </div>
        {item !== null && <TypeLabel item={shown} />}
      </header>
      <div className="log" ref={log} role="log" tabIndex={0} aria-label="Messages"
        onScroll={(e) => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
        {hasMore && <button type="button" className="btn plain center" onClick={older}>Show older messages</button>}
        {messages.length === 0 && (
          <div className="starters"><p>Say hello to {chat.other.name.split(' ')[0]}</p>
            {starters.map((s) => <button key={s} type="button" className="chip" onClick={() => { setText(s); box.current.focus(); }}>{s}</button>)}</div>
        )}
        {messages.map((m, i) => {
          const day = localDay(new Date(m.at));
          const newDay = i === 0 || localDay(new Date(messages[i - 1].at)) !== day;
          return (
            <div key={m.id} className="line">
              {newDay && <p className="day cap">{dayName(day)}</p>}
              <div className="bubble" data-mine={m.senderId === user.id ? '' : undefined}>
                {m.text}<time dateTime={m.at}>{time(m.at)}{m === lastMine && seen && ', seen'}</time>
              </div>
            </div>
          );
        })}
        {typing && <p className="typing">{chat.other.name.split(' ')[0]} is typing</p>}
      </div>
      {error && <p className="error thread-error" role="alert">{error}</p>}
      <form className="compose" onSubmit={send}>
        <textarea id="message" ref={box} rows={1} value={text} onChange={type} maxLength={2000} placeholder="Write a message" aria-label="Message"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
        <button className="btn round" aria-label="Send" disabled={!text.trim() || busy}><Icon name="send" /></button>
      </form>
    </section>
  );
}

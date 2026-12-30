import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { Picture } from '../components/ItemCard.jsx';
import { Thread } from '../components/Thread.jsx';
import { shortWhen } from '../format.js';
import { useSession } from '../session.jsx';

export default function Messages() {
  const { id } = useParams();
  const { user, socket } = useSession();
  const [chats, setChats] = useState();
  const [error, setError] = useState();

  const load = useCallback(() => api('/chats').then(
    (d) => { setChats(d.chats); setError(); }, (e) => setError(e.message),
  ), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!socket) return;
    const presence = ({ userId, online }) => setChats((all) => all?.map((c) => (
      c.other.id === userId ? { ...c, other: { ...c.other, online } } : c)));
    const on = { message: load, 'unread-changed': load, connect: load, presence };
    for (const [event, fn] of Object.entries(on)) socket.on(event, fn);
    return () => { for (const [event, fn] of Object.entries(on)) socket.off(event, fn); };
  }, [socket, load]);

  return (
    <div className="messages" data-open={id ? '' : undefined}>
      <aside>
        <h1>Messages</h1>
        {error && <p className="error" role="alert">{error}</p>}
        {!chats ? !error && <p className="wait">Loading</p> : chats.length === 0 ? (
          <div className="empty"><p>No conversations yet. Open an item and message the person who posted it.</p><Link className="btn" to="/">Browse items</Link></div>
        ) : (
          <ul>
            {chats.map((c) => (
              <li key={c.id}>
                <Link to={`/messages/${c.id}`} aria-current={c.id === id ? 'page' : undefined} data-unread={c.unread ? '' : undefined}>
                  <span className="thumb" data-online={c.other.online ? '' : undefined}><Picture item={c.item} /></span>
                  <span className="chat-text">
                    <span className="chat-top"><b>{c.other.name}</b><time>{shortWhen(c.lastMessage.at)}</time></span>
                    <span className="clip">{c.item.title}</span>
                    <span className="chat-top"><span className="clip last">{c.lastMessage.senderId === user.id && 'You: '}{c.lastMessage.text}</span>
                      {c.unread > 0 && <b className="dot">{c.unread}<span className="sr"> unread</span></b>}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </aside>
      {id ? <Thread key={id} id={id} /> : <div className="thread-none"><p>Pick a conversation to read it here.</p></div>}
    </div>
  );
}

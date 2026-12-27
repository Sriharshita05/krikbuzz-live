import { Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';
import { Empty, ErrorNote } from './Feedback.jsx';
import LoginPrompt from './LoginPrompt.jsx';

const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Chat({ matchId, messages, onSent }) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const list = useRef(null);

  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages]);

  const send = async (event) => {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/matches/${matchId}/chat`, { text });
      onSent([data.message]);
      setText('');
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      <ul ref={list} aria-label="Chat messages" aria-live="polite" tabIndex={0} className="h-80 space-y-3 overflow-y-auto pr-1">
        {!messages.length && <li><Empty>No messages yet. Say hello.</Empty></li>}
        {messages.map((m) => {
          const own = m.userId === user?.id;
          return (
            <li key={m.id} className={`flex gap-2 ${own ? 'flex-row-reverse' : ''}`}>
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-raised font-semibold uppercase">{m.name[0]}</span>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 ${own ? 'bg-live/15' : 'bg-raised'}`}>
                <p className="text-xs text-muted">{own ? 'You' : m.name}, <time dateTime={m.createdAt}>{time(m.createdAt)}</time></p>
                <p className="break-words">{m.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <ErrorNote>{error}</ErrorNote>
      {user ? (
        <form onSubmit={send} className="flex gap-2">
          <label htmlFor="chat-input" className="sr-only">Message</label>
          <input id="chat-input" className="field" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Message other fans" autoComplete="off" />
          <button type="submit" className="btn-primary" disabled={busy || !text.trim()}>
            <Send className="size-4" aria-hidden="true" /> <span>{busy ? 'Sending' : 'Send'}</span>
          </button>
        </form>
      ) : <LoginPrompt action="chat" />}
    </div>
  );
}

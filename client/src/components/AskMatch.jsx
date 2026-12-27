import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../services/api.js';

const SUGGESTIONS = ['Who is the top scorer?', 'What is the current score?', 'What is the run rate?', 'How many runs came in the previous over?', 'How many wickets have fallen?'];

// History is owned by the page, so switching tabs does not clear the conversation.
export default function AskMatch({ matchId, history, setHistory }) {
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef(null);

  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [history, busy]);

  const ask = async (text) => {
    const q = text.trim();
    if (!q || busy) return;
    setQuestion('');
    setBusy(true);
    setHistory((h) => [...h, { role: 'you', text: q }]);
    try {
      const { data } = await api.post(`/matches/${matchId}/ask`, { question: q });
      setHistory((h) => [...h, { role: 'match', text: data.answer }]);
    } catch (err) {
      setHistory((h) => [...h, { role: 'error', text: errorMessage(err) }]);
    }
    setBusy(false);
  };

  const bubble = { you: 'ml-auto bg-raised', match: 'border border-live/40 bg-live/10', error: 'border border-out/50 bg-out/10' };

  return (
    <div className="space-y-3">
      <div ref={list} aria-live="polite" tabIndex={0} aria-label="Conversation" className="h-72 space-y-2 overflow-y-auto pr-1">
        {!history.length && <p className="text-muted">Ask about the score, batters or overs. Answers use this match's recorded balls.</p>}
        {history.map((m, i) => (
          <p key={i} className={`w-fit max-w-[85%] rounded-2xl px-3 py-2 ${bubble[m.role]}`}>
            <span className="sr-only">{m.role === 'you' ? 'You: ' : 'Answer: '}</span>{m.text}
          </p>
        ))}
        {busy && <p role="status" className="animate-pulse text-muted">Checking the match data</p>}
      </div>
      <ul aria-label="Suggested questions" className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <li key={s}><button type="button" disabled={busy} onClick={() => ask(s)} className="btn-ghost rounded-full px-3 py-1 text-sm">{s}</button></li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); ask(question); }} className="flex gap-2">
        <label htmlFor="ask-input" className="sr-only">Your question</label>
        <input id="ask-input" className="field" value={question} maxLength={200} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about this match" />
        <button type="submit" className="btn-primary" disabled={busy || !question.trim()}>Ask</button>
      </form>
    </div>
  );
}

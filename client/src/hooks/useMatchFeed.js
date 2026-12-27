import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage, socketUrl } from '../services/api.js';

const HISTORY = 120;
const bySeq = (a, b) => a.seq - b.seq;

// Balls, commentary updates, chat and leaderboard signals for one match, over one WebSocket.
export function useMatchFeed(matchId) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [commentary, setCommentary] = useState({}); // by seq: may arrive before or after its ball
  const [chat, setChat] = useState([]);
  const [status, setStatus] = useState('connecting');
  const [error, setError] = useState('');
  const [scored, setScored] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const lastSeq = useRef(0);

  const addChat = useCallback((messages) => {
    setChat((old) => {
      const all = new Map([...old, ...messages].map((m) => [m.id, m]));
      return [...all.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-100);
    });
  }, []);

  useEffect(() => {
    let socket, timer, stopped = false, retries = 0;
    setMatch(null);
    setBalls([]);
    setChat([]);
    setCommentary({});
    setError('');

    const connect = () => {
      // Resume after the last ball we saw; the server replays anything missed.
      socket = new WebSocket(socketUrl(matchId, lastSeq.current));
      socket.onopen = () => {
        retries = 0;
        setStatus('live');
        api.get(`/matches/${matchId}/chat`).then((res) => addChat(res.data.messages)).catch(() => {});
      };
      socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'ball') {
          if (msg.seq <= lastSeq.current) return;
          lastSeq.current = msg.seq;
          setBalls((old) => [...old, msg.ball]);
        } else if (msg.type === 'commentary') setCommentary((old) => ({ ...old, [msg.seq]: msg.commentary }));
        else if (msg.type === 'chat') addChat([msg.message]);
        else if (msg.type === 'leaderboard_updated') setScored((n) => n + 1);
      };
      socket.onclose = () => {
        if (stopped) return;
        setStatus('reconnecting');
        timer = setTimeout(connect, Math.min(1000 * 2 ** retries++, 10000));
      };
    };

    api.get(`/matches/${matchId}`)
      .then(({ data }) => {
        if (stopped) return;
        setMatch(data.match);
        lastSeq.current = Math.max(0, data.match.score.lastSeq - HISTORY);
        connect();
      })
      .catch((err) => !stopped && setError(errorMessage(err)));

    return () => {
      stopped = true;
      clearTimeout(timer);
      socket?.close();
    };
  }, [matchId, attempt, addChat]);

  const loadEarlier = async () => {
    const first = balls[0]?.seq;
    if (!first || first <= 1) return;
    const { data } = await api.get(`/matches/${matchId}/balls`, { params: { since: Math.max(0, first - 61) } });
    setBalls((old) => [...data.balls.filter((b) => b.seq < old[0].seq), ...old].sort(bySeq));
  };

  return {
    match, balls, commentary, chat, status, error, scored, addChat, loadEarlier,
    retry: () => setAttempt((n) => n + 1),
  };
}

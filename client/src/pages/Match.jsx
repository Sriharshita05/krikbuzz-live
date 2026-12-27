import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import AskMatch from '../components/AskMatch.jsx';
import Chat from '../components/Chat.jsx';
import Commentary from '../components/Commentary.jsx';
import { ErrorNote, Loading } from '../components/Feedback.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import Predictions from '../components/Predictions.jsx';
import Scoreboard from '../components/Scoreboard.jsx';
import Tabs from '../components/Tabs.jsx';
import { useMatchFeed } from '../hooks/useMatchFeed.js';

// On wide screens commentary has its own column, so its tab is only for small screens.
const TABS = [
  { id: 'commentary', label: 'Commentary', className: 'lg:hidden' },
  { id: 'predict', label: 'Predict' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'chat', label: 'Chat' },
  { id: 'ask', label: 'Ask the Match' },
];
const isWide = () => window.matchMedia('(min-width: 64rem)').matches;

export default function Match() {
  const { id } = useParams();
  const feed = useMatchFeed(id);
  const [tab, setTab] = useState(() => (isWide() ? 'predict' : 'commentary'));
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 64rem)');
    const onChange = () => media.matches && setTab((t) => (t === 'commentary' ? 'predict' : t));
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  if (feed.error) return <ErrorNote onRetry={feed.retry}>{feed.error}</ErrorNote>;
  if (!feed.match) return <Loading label="Loading the match. A sleeping server can take a minute." />;

  const latest = feed.balls.at(-1);
  return (
    <div className="space-y-4">
      <Scoreboard match={feed.match} latest={latest} balls={feed.balls} status={feed.status} />
      <div className="grid gap-4 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section aria-label="Commentary" className="panel hidden max-h-[44rem] overflow-y-auto lg:block">
          <h2 className="font-score text-2xl font-bold">Ball by ball</h2>
          <Commentary balls={feed.balls} commentary={feed.commentary} loadEarlier={feed.loadEarlier} />
        </section>
        <section className="panel min-w-0">
          <Tabs tabs={TABS} active={tab} onChange={setTab} />
          <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
            {tab === 'commentary' && <Commentary balls={feed.balls} commentary={feed.commentary} loadEarlier={feed.loadEarlier} />}
            {tab === 'predict' && <Predictions matchId={id} latest={latest} scored={feed.scored} />}
            {tab === 'leaderboard' && <Leaderboard matchId={id} scored={feed.scored} />}
            {tab === 'chat' && <Chat matchId={id} messages={feed.chat} onSent={feed.addChat} />}
            {tab === 'ask' && <AskMatch matchId={id} history={history} setHistory={setHistory} />}
          </div>
        </section>
      </div>
    </div>
  );
}

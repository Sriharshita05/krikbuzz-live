// In-memory stand-in for ballStore.
export function memoryStore() {
  const balls = [];
  const match = { matchId: 'demo', team1: 'India', team2: 'Australia', status: 'live' };
  return {
    balls,
    findMatch: async (id) => (id === 'demo' ? match : null),
    latest: async () => balls.at(-1) ?? null,
    since: async (id, seq, limit) => balls.filter((b) => b.matchId === id && b.seq > seq).slice(0, limit),
    overBalls: async (id, innings, over) =>
      balls.filter((b) => b.matchId === id && b.innings === innings && b.over === over),
    inningsBalls: async (id, innings) => balls.filter((b) => b.matchId === id && b.innings === innings),
    setCommentary: async (id, seq, commentary) => {
      const row = balls.find((b) => b.matchId === id && b.seq === seq);
      if (row) row.commentary = commentary;
    },
    insert: async (ball) => {
      balls.push(ball);
      return ball;
    },
  };
}

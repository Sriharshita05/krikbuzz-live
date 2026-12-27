import { HttpError } from '../utils/HttpError.js';

const toPublic = (m) => ({ id: String(m._id), name: m.name, userId: String(m.userId), text: m.text, createdAt: m.createdAt });

export const chatController = ({ repo, isAbusive, broadcast }) => ({
  list: async (req, res) => res.json({ messages: (await repo.recent(req.params.id)).map(toPublic) }),
  create: async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 300) throw new HttpError(400, 'Message must be 1-300 characters');
    // Checked before saving, so rejected messages are never stored.
    if (await isAbusive(text)) throw new HttpError(422, 'Message rejected by moderation');
    const message = toPublic(await repo.insert({ matchId: req.params.id, userId: req.user.id, name: req.user.name, text }));
    broadcast(req.params.id, { type: 'chat', message });
    res.status(201).json({ message });
  },
});

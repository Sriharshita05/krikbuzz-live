import ChatMessage from '../models/ChatMessage.js';

export const chatRepo = {
  insert: async (doc) => (await ChatMessage.create(doc)).toObject(),
  recent: async (matchId) => (await ChatMessage.find({ matchId }).sort({ createdAt: -1 }).limit(50).lean()).reverse(),
};

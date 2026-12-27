import { HttpError } from '../utils/HttpError.js';

export const askController = (ask) => async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 200) throw new HttpError(400, 'Question must be 1-200 characters');
  res.json({ answer: await ask(req.params.id, question) });
};

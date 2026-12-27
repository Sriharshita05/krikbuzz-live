import { HttpError } from '../utils/HttpError.js';

export const requireMatch = (store) => async (req, res, next) => {
  if (!(await store.findMatch(req.params.id))) throw new HttpError(404, 'Match not found');
  next();
};

import { GoogleGenAI } from '@google/genai';

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const COOLDOWN_MS = 60 * 1000;

// Returns null without a key, so every AI feature falls back to its non-AI behaviour.
export function createGemini({ geminiApiKey, geminiModel = DEFAULT_MODEL }, client) {
  if (!geminiApiKey && !client) return null;
  const ai = client ?? new GoogleGenAI({ apiKey: geminiApiKey });
  let pausedUntil = 0;

  return async function generate({ system, prompt, json = false, timeoutMs = 5000 }) {
    if (Date.now() < pausedUntil) throw new Error('Gemini paused after a rate limit');
    try {
      const response = await ai.models.generateContent({
        model: geminiModel,
        contents: prompt,
        config: {
          systemInstruction: system,
          abortSignal: AbortSignal.timeout(timeoutMs),
          ...(json && { responseMimeType: 'application/json' }),
        },
      });
      const text = response.text?.trim();
      if (!text) throw new Error('Empty Gemini response');
      return json ? JSON.parse(text) : text;
    } catch (err) {
      if (err.status === 429) pausedUntil = Date.now() + COOLDOWN_MS; // stop hammering an exhausted quota
      throw err;
    }
  };
}

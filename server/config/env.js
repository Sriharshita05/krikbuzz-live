import 'dotenv/config';

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET'];

export function loadEnv(source = process.env) {
  const missing = REQUIRED.filter((key) => !source[key]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  if (source.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');

  return {
    port: Number(source.PORT) || 5000,
    mongoUri: source.MONGODB_URI,
    jwtSecret: source.JWT_SECRET,
    clientUrl: (source.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
    adminEmail: source.ADMIN_EMAIL,
    adminPassword: source.ADMIN_PASSWORD,
    geminiApiKey: source.GEMINI_API_KEY,
    geminiModel: source.GEMINI_MODEL || undefined,
  };
}

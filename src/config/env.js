import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/realtime-chat',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'development-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'development-refresh-secret',
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || '7d',
  cookieName: process.env.COOKIE_NAME || 'chat_refresh_token',
  googleClientId: process.env.GOOGLE_CLIENT_ID || ''
};

export const isProduction = env.nodeEnv === 'production';

export default env;

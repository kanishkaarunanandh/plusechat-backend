import { env } from './env.js';

const corsOptions = {
  origin: env.clientUrl,
  credentials: true
};

export default corsOptions;

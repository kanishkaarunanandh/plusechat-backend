import { Router } from 'express';
import {
  googleSignIn,
  login,
  logout,
  refreshToken,
  register
} from '../controllers/auth.controller.js';
import validate from '../middleware/validate.middleware.js';
import {
  googleAuthSchema,
  loginSchema,
  registerSchema
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/google', validate(googleAuthSchema), googleSignIn);
router.post('/refresh', refreshToken);
router.post('/logout', logout);

export default router;

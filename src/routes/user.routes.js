import { Router } from 'express';
import {
  searchUsers,
  getProfile,
  updateProfile
} from '../controllers/user.controller.js';
import verifyJwt from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', verifyJwt, searchUsers);
router.get('/:id', verifyJwt, getProfile);
router.put('/:id', verifyJwt, updateProfile);

export default router;

import { Router } from 'express';
import {
  addRoomMembers,
  createRoom,
  getRooms,
  joinRoom
} from '../controllers/room.controller.js';
import verifyJwt from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { addRoomMembersSchema, roomIdSchema } from '../validators/room.validator.js';

const router = Router();

router.get('/', verifyJwt, getRooms);
router.post('/', verifyJwt, createRoom);
router.post('/:roomId/join', verifyJwt, joinRoom);
router.post('/:roomId/members', verifyJwt, validate(roomIdSchema, 'params'), validate(addRoomMembersSchema), addRoomMembers);

export default router;

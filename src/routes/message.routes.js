import { Router } from 'express';
import {
  createMessage,
  deleteMessage,
  getMessages
} from '../controllers/message.controller.js';
import verifyJwt from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createMessageSchema,
  deleteMessageSchema,
  roomMessagesSchema
} from '../validators/message.validator.js';

const router = Router();

router.post('/:roomId', verifyJwt, validate(roomMessagesSchema, 'params'), validate(createMessageSchema), createMessage);
router.get('/:roomId', verifyJwt, validate(roomMessagesSchema, 'params'), getMessages);
router.delete('/:messageId', verifyJwt, validate(deleteMessageSchema, 'params'), deleteMessage);

export default router;

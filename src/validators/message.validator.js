import Joi from 'joi';

export const roomMessagesSchema = Joi.object({
  roomId: Joi.string().hex().length(24).required()
});

export const createMessageSchema = Joi.object({
  content: Joi.string().trim().min(1).max(2000).required()
});

export const deleteMessageSchema = Joi.object({
  messageId: Joi.string().hex().length(24).required()
});

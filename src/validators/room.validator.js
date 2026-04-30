import Joi from 'joi';

export const roomIdSchema = Joi.object({
  roomId: Joi.string().hex().length(24).required()
});

export const addRoomMembersSchema = Joi.object({
  memberIds: Joi.array()
    .items(Joi.string().hex().length(24))
    .min(1)
    .required()
});

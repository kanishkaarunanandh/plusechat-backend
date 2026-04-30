import { StatusCodes } from 'http-status-codes';
import Message from '../models/Message.js';
import Room from '../models/Room.js';
import asyncHandler from '../utils/asyncHandler.js';
import apiResponse from '../utils/apiResponse.js';

/**
 * Persists a new room message authored by the authenticated user.
 */
export const createMessage = asyncHandler(async (request, response) => {
  const room = await Room.findById(request.params.roomId);

  if (!room) {
    return response
      .status(StatusCodes.NOT_FOUND)
      .json(apiResponse(false, null, 'Room not found.'));
  }

  const isMember = room.members.some((memberId) => (
    memberId.toString() === request.user.id
  ));

  if (!isMember) {
    return response
      .status(StatusCodes.FORBIDDEN)
      .json(apiResponse(false, null, 'You are not a member of this room.'));
  }

  const message = await Message.create({
    sender: request.user.id,
    room: request.params.roomId,
    content: request.body.content.trim(),
    readBy: [request.user.id]
  });

  room.lastMessage = message._id;
  await room.save();

  const populatedMessage = await Message.findById(message._id)
    .populate('sender', 'name email avatar status')
    .populate('room', 'name isGroup members');

  return response
    .status(StatusCodes.CREATED)
    .json(apiResponse(true, populatedMessage, 'Message sent successfully.'));
});

/**
 * Returns ordered message history for a room the user belongs to.
 */
export const getMessages = asyncHandler(async (request, response) => {
  const room = await Room.findById(request.params.roomId);

  if (!room) {
    return response
      .status(StatusCodes.NOT_FOUND)
      .json(apiResponse(false, null, 'Room not found.'));
  }

  const isMember = room.members.some((memberId) => (
    memberId.toString() === request.user.id
  ));

  if (!isMember) {
    return response
      .status(StatusCodes.FORBIDDEN)
      .json(apiResponse(false, null, 'You are not a member of this room.'));
  }

  const messages = await Message.find({ room: request.params.roomId })
    .populate('sender', 'name email avatar status')
    .sort({ createdAt: 1 });

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, messages, 'Messages fetched successfully.'));
});

/**
 * Soft deletes a message when requested by the original sender.
 */
export const deleteMessage = asyncHandler(async (request, response) => {
  const message = await Message.findById(request.params.messageId);

  if (!message) {
    return response
      .status(StatusCodes.NOT_FOUND)
      .json(apiResponse(false, null, 'Message not found.'));
  }

  if (message.sender.toString() !== request.user.id) {
    return response
      .status(StatusCodes.FORBIDDEN)
      .json(apiResponse(false, null, 'You can only delete your own messages.'));
  }

  await message.deleteOne();

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, null, 'Message deleted successfully.'));
});

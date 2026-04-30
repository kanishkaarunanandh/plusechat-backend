import { StatusCodes } from 'http-status-codes';
import Room from '../models/Room.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import apiResponse from '../utils/apiResponse.js';
import { emitToUser } from '../services/socket.service.js';

const roomPopulation = [
  { path: 'members', select: 'name email avatar status' },
  {
    path: 'lastMessage',
    populate: {
      path: 'sender',
      select: 'name avatar'
    }
  }
];

/**
 * Creates a direct or group room and seeds the member list.
 */
export const createRoom = asyncHandler(async (request, response) => {
  const {
    name,
    memberIds = [],
    isGroup = false
  } = request.body;

  const uniqueMemberIds = [...new Set([request.user.id, ...memberIds])];
  const members = await User.find({ _id: { $in: uniqueMemberIds } }).select('_id');

  if (members.length !== uniqueMemberIds.length) {
    return response
      .status(StatusCodes.BAD_REQUEST)
      .json(apiResponse(false, null, 'One or more members do not exist.'));
  }

  if (!isGroup && uniqueMemberIds.length === 2) {
    const existingDirectRoom = await Room.findOne({
      isGroup: false,
      members: { $all: uniqueMemberIds },
      $expr: {
        $eq: [{ $size: '$members' }, uniqueMemberIds.length]
      }
    })
      .populate('members', 'name email avatar status')
      .populate({
        path: 'lastMessage',
        populate: {
          path: 'sender',
          select: 'name avatar'
        }
      });

    if (existingDirectRoom) {
      return response
        .status(StatusCodes.OK)
        .json(apiResponse(true, existingDirectRoom, 'Direct room already exists.'));
    }
  }

  const room = await Room.create({
    name: name || 'Direct conversation',
    isGroup,
    members: uniqueMemberIds
  });

  const populatedRoom = await Room.findById(room._id)
    .populate(roomPopulation);

  return response
    .status(StatusCodes.CREATED)
    .json(apiResponse(true, populatedRoom, 'Room created successfully.'));
});

/**
 * Returns all rooms for the authenticated user.
 */
export const getRooms = asyncHandler(async (request, response) => {
  const rooms = await Room.find({ members: request.user.id })
    .populate(roomPopulation)
    .sort({ updatedAt: -1 });

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, rooms, 'Rooms fetched successfully.'));
});

/**
 * Adds the authenticated user to an existing room when missing.
 */
export const joinRoom = asyncHandler(async (request, response) => {
  const room = await Room.findById(request.params.roomId);

  if (!room) {
    return response
      .status(StatusCodes.NOT_FOUND)
      .json(apiResponse(false, null, 'Room not found.'));
  }

  const isAlreadyMember = room.members.some((memberId) => (
    memberId.toString() === request.user.id
  ));

  if (!isAlreadyMember) {
    room.members.push(request.user.id);
    await room.save();
  }

  const populatedRoom = await Room.findById(room._id)
    .populate(roomPopulation);

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, populatedRoom, 'Room joined successfully.'));
});

/**
 * Adds new members to an existing group room and notifies affected users.
 */
export const addRoomMembers = asyncHandler(async (request, response) => {
  const { memberIds = [] } = request.body;
  const room = await Room.findById(request.params.roomId);

  if (!room) {
    return response
      .status(StatusCodes.NOT_FOUND)
      .json(apiResponse(false, null, 'Room not found.'));
  }

  if (!room.isGroup) {
    return response
      .status(StatusCodes.BAD_REQUEST)
      .json(apiResponse(false, null, 'Members can only be added to group chats.'));
  }

  const isMember = room.members.some((memberId) => memberId.toString() === request.user.id);
  if (!isMember) {
    return response
      .status(StatusCodes.FORBIDDEN)
      .json(apiResponse(false, null, 'You must be a room member to invite others.'));
  }

  const dedupedMemberIds = [...new Set(memberIds)].filter((memberId) => (
    !room.members.some((existingId) => existingId.toString() === memberId)
  ));

  if (!dedupedMemberIds.length) {
    const existingRoom = await Room.findById(room._id).populate(roomPopulation);
    return response
      .status(StatusCodes.OK)
      .json(apiResponse(true, existingRoom, 'No new members were added.'));
  }

  const users = await User.find({ _id: { $in: dedupedMemberIds } }).select('_id');
  if (users.length !== dedupedMemberIds.length) {
    return response
      .status(StatusCodes.BAD_REQUEST)
      .json(apiResponse(false, null, 'One or more selected users do not exist.'));
  }

  room.members.push(...dedupedMemberIds);
  await room.save();

  const populatedRoom = await Room.findById(room._id).populate(roomPopulation);
  populatedRoom.members.forEach((member) => {
    emitToUser(member._id.toString(), 'room_updated', populatedRoom.toObject());
  });

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, populatedRoom, 'Members added successfully.'));
});

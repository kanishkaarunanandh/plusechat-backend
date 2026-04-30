import { StatusCodes } from 'http-status-codes';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import apiResponse from '../utils/apiResponse.js';

const projection = 'name email avatar status bio createdAt updatedAt';

/**
 * Searches users by name or email for room creation flows.
 */
export const searchUsers = asyncHandler(async (request, response) => {
  const query = (request.query.query || '').trim();
  const matcher = query
    ? {
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    }
    : {};

  const users = await User.find({
    _id: { $ne: request.user.id },
    ...matcher
  })
    .select(projection)
    .sort({ name: 1 })
    .limit(15);

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, users, 'Users fetched successfully.'));
});

/**
 * Returns a single public user profile.
 */
export const getProfile = asyncHandler(async (request, response) => {
  const user = await User.findById(request.params.id).select(projection);

  if (!user) {
    return response
      .status(StatusCodes.NOT_FOUND)
      .json(apiResponse(false, null, 'User not found.'));
  }

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, user, 'Profile fetched successfully.'));
});

/**
 * Updates the currently authenticated user's profile fields.
 */
export const updateProfile = asyncHandler(async (request, response) => {
  if (request.user.id !== request.params.id) {
    return response
      .status(StatusCodes.FORBIDDEN)
      .json(apiResponse(false, null, 'You can only update your own profile.'));
  }

  const updates = {
    name: request.body.name,
    avatar: request.body.avatar,
    bio: request.body.bio,
    status: request.body.status
  };

  const user = await User.findByIdAndUpdate(
    request.params.id,
    updates,
    { new: true, runValidators: true }
  ).select(projection);

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, user, 'Profile updated successfully.'));
});

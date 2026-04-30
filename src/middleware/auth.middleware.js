import { StatusCodes } from 'http-status-codes';
import User from '../models/User.js';
import apiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../services/jwt.service.js';

/**
 * Verifies the access token and attaches the authenticated user to the request.
 */
const verifyJwt = asyncHandler(async (request, response, next) => {
  const authHeader = request.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Authentication token is required.'));
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub).select('name email avatar status bio');

  if (!user) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Authentication token is invalid.'));
  }

  request.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    status: user.status,
    bio: user.bio
  };

  next();
});

export default verifyJwt;

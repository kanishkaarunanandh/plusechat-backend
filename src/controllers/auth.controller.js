import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { StatusCodes } from 'http-status-codes';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import apiResponse from '../utils/apiResponse.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../services/jwt.service.js';
import { env, isProduction } from '../config/env.js';

const googleClient = env.googleClientId
  ? new OAuth2Client(env.googleClientId)
  : null;

const cookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? 'none' : 'lax',
  secure: isProduction,
  maxAge: 7 * 24 * 60 * 60 * 1000
};

const toPublicUser = (userDocument) => ({
  id: userDocument._id,
  name: userDocument.name,
  email: userDocument.email,
  avatar: userDocument.avatar,
  status: userDocument.status,
  bio: userDocument.bio
});

/**
 * Registers a new user account and issues authentication tokens.
 */
export const register = asyncHandler(async (request, response) => {
  const { name, email, password } = request.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return response
      .status(StatusCodes.CONFLICT)
      .json(apiResponse(false, null, 'Email is already registered.'));
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    password: hashedPassword
  });

  const accessToken = signAccessToken({ sub: user._id.toString() });
  const refreshToken = signRefreshToken({ sub: user._id.toString() });

  user.refreshToken = refreshToken;
  user.status = 'online';
  await user.save();

  response.cookie(env.cookieName, refreshToken, cookieOptions);

  return response
    .status(StatusCodes.CREATED)
    .json(apiResponse(true, {
      user: toPublicUser(user),
      token: accessToken
    }, 'Account created successfully.'));
});

/**
 * Authenticates a user and issues fresh access and refresh tokens.
 */
export const login = asyncHandler(async (request, response) => {
  const { email, password } = request.body;
  const user = await User.findOne({ email }).select('+password');

  if (!user || !user.password) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Use Google sign-in for this account or check your credentials.'));
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Invalid credentials.'));
  }

  const accessToken = signAccessToken({ sub: user._id.toString() });
  const refreshToken = signRefreshToken({ sub: user._id.toString() });

  user.refreshToken = refreshToken;
  user.status = 'online';
  await user.save();

  response.cookie(env.cookieName, refreshToken, cookieOptions);

  return response.status(StatusCodes.OK).json(apiResponse(true, {
    user: toPublicUser(user),
    token: accessToken
  }, 'Signed in successfully.'));
});

/**
 * Exchanges a Google credential for an application session.
 */
export const googleSignIn = asyncHandler(async (request, response) => {
  if (!googleClient || !env.googleClientId) {
    return response
      .status(StatusCodes.SERVICE_UNAVAILABLE)
      .json(apiResponse(false, null, 'Google sign-in is not configured on the server.'));
  }

  const { credential } = request.body;
  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: env.googleClientId
  });
  const payload = ticket.getPayload();

  if (!payload?.email) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Google account email is unavailable.'));
  }

  let user = await User.findOne({
    $or: [
      { googleId: payload.sub },
      { email: payload.email }
    ]
  }).select('+refreshToken');

  if (!user) {
    user = await User.create({
      name: payload.name || payload.email.split('@')[0],
      email: payload.email,
      avatar: payload.picture || '',
      authProvider: 'google',
      googleId: payload.sub,
      status: 'online'
    });
  } else {
    user.name = payload.name || user.name;
    user.avatar = payload.picture || user.avatar;
    user.authProvider = 'google';
    user.googleId = payload.sub;
    user.status = 'online';
  }

  const accessToken = signAccessToken({ sub: user._id.toString() });
  const refreshToken = signRefreshToken({ sub: user._id.toString() });
  user.refreshToken = refreshToken;
  await user.save();

  response.cookie(env.cookieName, refreshToken, cookieOptions);

  return response.status(StatusCodes.OK).json(apiResponse(true, {
    user: toPublicUser(user),
    token: accessToken
  }, 'Signed in with Google successfully.'));
});

/**
 * Rotates access and refresh tokens using the httpOnly refresh cookie.
 */
export const refreshToken = asyncHandler(async (request, response) => {
  const refreshCookie = request.cookies[env.cookieName];

  if (!refreshCookie) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Refresh token is missing.'));
  }

  const payload = verifyRefreshToken(refreshCookie);
  const user = await User.findById(payload.sub).select('+refreshToken');

  if (!user || user.refreshToken !== refreshCookie) {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Refresh token is invalid.'));
  }

  const nextAccessToken = signAccessToken({ sub: user._id.toString() });
  const nextRefreshToken = signRefreshToken({ sub: user._id.toString() });

  user.refreshToken = nextRefreshToken;
  await user.save();

  response.cookie(env.cookieName, nextRefreshToken, cookieOptions);

  return response.status(StatusCodes.OK).json(apiResponse(true, {
    user: toPublicUser(user),
    token: nextAccessToken
  }, 'Token refreshed successfully.'));
});

/**
 * Revokes the current refresh token and clears the auth cookie.
 */
export const logout = asyncHandler(async (request, response) => {
  const refreshCookie = request.cookies[env.cookieName];

  if (refreshCookie) {
    const user = await User.findOne({ refreshToken: refreshCookie });
    if (user) {
      user.refreshToken = undefined;
      user.status = 'offline';
      await user.save();
    }
  }

  response.clearCookie(env.cookieName, cookieOptions);

  return response
    .status(StatusCodes.OK)
    .json(apiResponse(true, null, 'Signed out successfully.'));
});

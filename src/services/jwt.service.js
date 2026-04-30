import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Signs a short-lived access token for API and socket authentication.
 * @param {object} payload
 * @returns {string}
 */
export const signAccessToken = (payload) => jwt.sign(payload, env.jwtAccessSecret, {
  expiresIn: env.accessTokenTtl
});

/**
 * Signs a refresh token used to rotate access tokens.
 * @param {object} payload
 * @returns {string}
 */
export const signRefreshToken = (payload) => jwt.sign(payload, env.jwtRefreshSecret, {
  expiresIn: env.refreshTokenTtl
});

/**
 * Verifies an access token and returns its payload.
 * @param {string} token
 * @returns {object}
 */
export const verifyAccessToken = (token) => jwt.verify(token, env.jwtAccessSecret);

/**
 * Verifies a refresh token and returns its payload.
 * @param {string} token
 * @returns {object}
 */
export const verifyRefreshToken = (token) => jwt.verify(token, env.jwtRefreshSecret);

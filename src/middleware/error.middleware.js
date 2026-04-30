import { StatusCodes } from 'http-status-codes';
import apiResponse from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

/**
 * Converts known application errors into standardized API responses.
 */
const errorMiddleware = (error, _request, response, _next) => {
  logger.error(error.stack || error.message);

  if (error.isJoi) {
    return response
      .status(StatusCodes.BAD_REQUEST)
      .json(apiResponse(false, null, error.details[0]?.message || 'Validation failed.'));
  }

  if (error.name === 'ValidationError') {
    return response
      .status(StatusCodes.BAD_REQUEST)
      .json(apiResponse(false, null, error.message));
  }

  if (error.name === 'CastError') {
    return response
      .status(StatusCodes.BAD_REQUEST)
      .json(apiResponse(false, null, `Invalid ${error.path}: ${error.value}`));
  }

  if (error.name === 'JsonWebTokenError') {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Invalid authentication token.'));
  }

  if (error.name === 'TokenExpiredError') {
    return response
      .status(StatusCodes.UNAUTHORIZED)
      .json(apiResponse(false, null, 'Authentication token has expired.'));
  }

  return response
    .status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR)
    .json(apiResponse(false, null, error.message || 'Internal server error.'));
};

export default errorMiddleware;

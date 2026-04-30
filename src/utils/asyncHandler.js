/**
 * Wraps an async Express handler and forwards rejections to next().
 * @param {Function} handler
 * @returns {Function}
 */
const asyncHandler = (handler) => (request, response, next) => {
  Promise.resolve(handler(request, response, next)).catch(next);
};

export default asyncHandler;

/**
 * Creates the standardized API response payload.
 * @param {boolean} success
 * @param {any} data
 * @param {string} message
 * @returns {{success: boolean, data: any, message: string}}
 */
const apiResponse = (success, data = null, message = '') => ({
  success,
  data,
  message
});

export default apiResponse;

/**
 * Validates a request segment against a Joi schema before continuing.
 * @param {import('joi').ObjectSchema} schema
 * @param {'body' | 'params' | 'query'} property
 */
const validate = (schema, property = 'body') => (request, _response, next) => {
  const { error, value } = schema.validate(request[property], {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return next(error);
  }

  request[property] = value;
  next();
};

export default validate;

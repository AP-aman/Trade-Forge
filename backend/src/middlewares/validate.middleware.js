const { AppError } = require('./error.middleware');

/**
 * Validates req[target] against a Zod schema before passing control downstream.
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const payload = req[target] === undefined ? {} : req[target];
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => {
        const field = issue.path.length ? `${issue.path.join('.')}: ` : '';
        return `${field}${issue.message}`;
      })
      .join('; ');

    return next(new AppError(message, 400, 'VALIDATION_ERROR'));
  }

  req[target] = parsed.data;
  return next();
};

module.exports = { validate };

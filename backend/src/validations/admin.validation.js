const { z } = require('zod');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  role: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(['user', 'admin']))
    .optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

const userIdParamSchema = z.object({
  id: z
    .string({ error: 'User ID is required' })
    .trim()
    .regex(OBJECT_ID_REGEX, 'Invalid user ID format'),
});

module.exports = {
  listUsersQuerySchema,
  userIdParamSchema,
};

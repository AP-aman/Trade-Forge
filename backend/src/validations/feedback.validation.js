const { z } = require('zod');
const {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
} = require('../models/Feedback');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const optionalTrimmedString = (maxLength) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .transform((val) => (val === '' ? undefined : val));

const createFeedbackSchema = z.object({
  category: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(FEEDBACK_CATEGORIES))
    .default('UI_UX'),
  rating: z.coerce
    .number({ error: 'Rating must be a number between 1 and 5' })
    .int('Rating must be a whole star between 1 and 5')
    .min(1, 'Rating must be at least 1 star')
    .max(5, 'Rating cannot exceed 5 stars'),
  message: z
    .string({ error: 'Feedback message is required' })
    .trim()
    .min(5, 'Please write at least 5 characters of feedback')
    .max(1000, 'Feedback message cannot exceed 1000 characters'),
  name: optionalTrimmedString(80),
  email: z
    .union([
      z.literal(''),
      z.string().trim().email('Please provide a valid email address').max(120),
    ])
    .optional()
    .transform((val) => (val === '' ? undefined : val)),
  pagePath: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((val) => (val && val.startsWith('/') ? val : '/')),
});

const listFeedbackQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(FEEDBACK_STATUSES))
    .optional(),
  category: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(FEEDBACK_CATEGORIES))
    .optional(),
});

const updateFeedbackStatusSchema = z.object({
  status: z
    .string({ error: 'Status is required' })
    .trim()
    .toUpperCase()
    .pipe(z.enum(FEEDBACK_STATUSES)),
});

const feedbackIdParamSchema = z.object({
  id: z
    .string({ error: 'Feedback ID is required' })
    .trim()
    .regex(OBJECT_ID_REGEX, 'Invalid feedback ID format'),
});

module.exports = {
  createFeedbackSchema,
  listFeedbackQuerySchema,
  updateFeedbackStatusSchema,
  feedbackIdParamSchema,
};

const { z } = require('zod');
const { STATUSES } = require('../logic/bookingStateMachine');

/**
 * Validation schemas for the Booking engine.
 * Follows the same Zod-first pattern used across the codebase.
 */

// POST /api/bookings
const createBookingSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  wardId: z.string().min(1, 'Ward is required'),
  scheduledTime: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'scheduledTime must be a valid ISO date string'),
  address: z.string().min(5, 'Address must be at least 5 characters long'),
  description: z.string().min(10, 'Description must be at least 10 characters long'),
  price: z.preprocess(
    (val) => (typeof val === 'string' ? parseFloat(val) : val),
    z.number().positive('Price must be a positive number')
  )
});

// PATCH /api/bookings/:id/status
const transitionBookingSchema = z.object({
  status: z.enum(Object.values(STATUSES), {
    errorMap: () => ({ message: 'Invalid target status' })
  })
});

// PATCH /api/bookings/:id/assign
const assignProfessionalSchema = z.object({
  professionalId: z.string().min(1, 'professionalId is required')
});

module.exports = {
  createBookingSchema,
  transitionBookingSchema,
  assignProfessionalSchema
};

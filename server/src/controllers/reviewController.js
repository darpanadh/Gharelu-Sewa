const prisma = require('../config/db');
const { z } = require('zod');
const { emitToUser } = require('../sockets/socket');

const REVIEWABLE_STATUSES = ['COMPLETED', 'PAID', 'CLOSED'];

const createReviewSchema = z.object({
  bookingId: z.string().min(1, 'bookingId is required'),
  rating: z.preprocess(
    (val) => (typeof val === 'string' ? parseInt(val, 10) : val),
    z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5')
  ),
  comment: z.string().max(1000).optional()
});

// POST /api/reviews (CUSTOMER only)
const createReview = async (req, res, next) => {
  try {
    const data = createReviewSchema.parse(req.body);

    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId },
      include: { reviews: true }
    });

    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.customerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only review your own bookings' });
    }
    if (!booking.professionalId) {
      return res.status(400).json({ error: 'Booking has no assigned professional to review' });
    }
    if (!REVIEWABLE_STATUSES.includes(booking.status)) {
      return res.status(400).json({ error: 'Only completed bookings can be reviewed' });
    }
    if (booking.reviews.length > 0) {
      return res.status(409).json({ error: 'A review already exists for this booking' });
    }

    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        customerId: req.user.id,
        professionalId: booking.professionalId,
        rating: data.rating,
        comment: data.comment || null
      },
      include: { customer: { select: { id: true, name: true } } }
    });

    // Recalculate the professional's average rating
    const agg = await prisma.review.aggregate({
      where: { professionalId: booking.professionalId },
      _avg: { rating: true }
    });
    const newAvg = Math.round((agg._avg.rating || 0) * 100) / 100;

    const professional = await prisma.professional.update({
      where: { id: booking.professionalId },
      data: { avgRating: newAvg },
      select: { userId: true }
    });

    emitToUser(professional.userId, 'notification:new', {
      type: 'SYSTEM',
      message: `You received a ${data.rating}-star review`
    });

    res.status(201).json({ message: 'Review submitted', review, avgRating: newAvg });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/professional/:professionalId
const getReviewsForProfessional = async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { professionalId: req.params.professionalId },
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(reviews);
  } catch (error) {
    next(error);
  }
};

module.exports = { createReview, getReviewsForProfessional };

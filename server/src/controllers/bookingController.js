const prisma = require('../config/db');
const { emitToUser, emitToRole } = require('../sockets/socket');
const { canTransition, STATUSES } = require('../logic/bookingStateMachine');
const {
  createBookingSchema,
  transitionBookingSchema,
  assignProfessionalSchema
} = require('../validators/bookingValidator');

/**
 * Shared include shape so every booking response carries consistent relations.
 */
const bookingInclude = {
  category: true,
  ward: true,
  customer: { select: { id: true, name: true, email: true, phone: true } },
  professional: {
    include: { user: { select: { id: true, name: true, email: true, phone: true } } }
  },
  history: { orderBy: { changedAt: 'asc' } },
  reviews: { select: { id: true, rating: true } },
  payments: { select: { id: true, status: true, method: true, amount: true } }
};

/**
 * Helper: create a notification row AND push it over the socket.
 */
const notify = async (userId, type, message) => {
  const notification = await prisma.notification.create({
    data: { userId, type, message }
  });
  emitToUser(userId, 'notification:new', notification);
  return notification;
};

// POST /api/bookings (CUSTOMER only)
const createBooking = async (req, res, next) => {
  try {
    const data = createBookingSchema.parse(req.body);

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          customerId: req.user.id,
          categoryId: data.categoryId,
          wardId: data.wardId,
          status: STATUSES.REQUESTED,
          scheduledTime: new Date(data.scheduledTime),
          address: data.address,
          description: data.description,
          price: data.price
        }
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId: created.id,
          fromStatus: 'NONE',
          toStatus: STATUSES.REQUESTED,
          changedBy: req.user.id
        }
      });

      return tx.booking.findUnique({ where: { id: created.id }, include: bookingInclude });
    });

    // Notify all admins (DB + socket)
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
    const message = `New booking request from ${booking.customer.name} for ${booking.category.name}`;
    await Promise.all(admins.map((a) => notify(a.id, 'BOOKING_NEW', message)));

    emitToRole('ADMIN', 'booking:new', {
      bookingId: booking.id,
      customer: booking.customer.name,
      category: booking.category.name,
      ward: booking.ward.wardName,
      status: booking.status,
      scheduledTime: booking.scheduledTime
    });

    res.status(201).json({ message: 'Booking request created', booking });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/mine (authenticated)
const getMyBookings = async (req, res, next) => {
  try {
    let whereClause;

    if (req.user.role === 'CUSTOMER') {
      whereClause = { customerId: req.user.id };
    } else if (req.user.role === 'PROFESSIONAL') {
      const professional = await prisma.professional.findUnique({
        where: { userId: req.user.id },
        select: { id: true }
      });
      if (!professional) return res.json([]);
      whereClause = { professionalId: professional.id };
    } else {
      // Admins should use GET /api/bookings
      whereClause = {};
    }

    const bookings = await prisma.booking.findMany({
      where: whereClause,
      include: bookingInclude,
      orderBy: { createdAt: 'desc' }
    });

    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/:id (authenticated — customer, assigned professional, or admin)
const getBookingById = async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: { ...bookingInclude, reviews: true, payments: true }
    });

    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const isCustomer = booking.customerId === req.user.id;
    const isAssignedPro = booking.professional?.user?.id === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isCustomer && !isAssignedPro && !isAdmin) {
      return res.status(403).json({ error: 'You are not authorized to view this booking' });
    }

    res.json(booking);
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings (ADMIN only — paginated + status filter)
const getAllBookings = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const { status } = req.query;

    const where = status ? { status } : {};

    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        include: bookingInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      })
    ]);

    res.json({
      bookings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/bookings/:id/status (authenticated)
const transitionBookingStatus = async (req, res, next) => {
  try {
    const { status: newStatus } = transitionBookingSchema.parse(req.body);

    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: { professional: { select: { userId: true } } }
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    // Authorization: only the customer, the assigned professional, or an admin may act.
    const isCustomer = booking.customerId === req.user.id;
    const isAssignedPro = booking.professional?.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';
    if (!isCustomer && !isAssignedPro && !isAdmin) {
      return res.status(403).json({ error: 'You are not authorized to modify this booking' });
    }

    // Validate the transition against the state machine
    const check = canTransition(booking.status, newStatus, req.user.role);
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id: booking.id },
        data: { status: newStatus },
        include: bookingInclude
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          fromStatus: booking.status,
          toStatus: newStatus,
          changedBy: req.user.id
        }
      });
      return result;
    });

    // Notify affected parties (DB + socket)
    const message = `Booking for ${updated.category.name} is now ${newStatus}`;
    const targets = new Set();
    targets.add(updated.customerId);
    if (updated.professional?.user?.id) targets.add(updated.professional.user.id);
    targets.delete(req.user.id); // don't notify the actor

    await Promise.all([...targets].map((uid) => notify(uid, 'BOOKING_STATUS', message)));

    const payload = { bookingId: updated.id, status: newStatus, booking: updated };
    emitToUser(updated.customerId, 'booking:status_updated', payload);
    if (updated.professional?.user?.id) {
      emitToUser(updated.professional.user.id, 'booking:status_updated', payload);
    }

    res.json({ message: 'Booking status updated', booking: updated });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/bookings/:id/assign (ADMIN only)
const assignProfessional = async (req, res, next) => {
  try {
    const { professionalId } = assignProfessionalSchema.parse(req.body);

    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    // Validate the transition first (REQUESTED or RE_MATCHING → PROFESSIONAL_ASSIGNED)
    const check = canTransition(booking.status, STATUSES.PROFESSIONAL_ASSIGNED, 'ADMIN');
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }

    // Verify professional exists, is approved, and serves this ward + category
    const professional = await prisma.professional.findUnique({
      where: { id: professionalId },
      include: {
        user: { select: { id: true, name: true } },
        categories: { where: { categoryId: booking.categoryId }, select: { categoryId: true } },
        wards: { where: { wardId: booking.wardId }, select: { wardId: true } }
      }
    });

    if (!professional) return res.status(404).json({ error: 'Professional not found' });
    if (professional.verificationStatus !== 'APPROVED') {
      return res.status(400).json({ error: 'Professional is not an approved provider' });
    }
    if (professional.categories.length === 0) {
      return res.status(400).json({ error: 'Professional does not serve this category' });
    }
    if (professional.wards.length === 0) {
      return res.status(400).json({ error: 'Professional does not serve this ward' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id: booking.id },
        data: { professionalId, status: STATUSES.PROFESSIONAL_ASSIGNED },
        include: bookingInclude
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          fromStatus: booking.status,
          toStatus: STATUSES.PROFESSIONAL_ASSIGNED,
          changedBy: req.user.id
        }
      });
      return result;
    });

    // Notify both customer and professional
    await notify(
      updated.customerId,
      'BOOKING_STATUS',
      `${professional.user.name} has been assigned to your ${updated.category.name} booking`
    );
    await notify(
      professional.user.id,
      'BOOKING_NEW',
      `You have been assigned a new ${updated.category.name} job in ${updated.ward.wardName}`
    );

    const payload = { bookingId: updated.id, status: updated.status, booking: updated };
    emitToUser(updated.customerId, 'booking:status_updated', payload);
    emitToUser(professional.user.id, 'booking:status_updated', payload);

    res.json({ message: 'Professional assigned', booking: updated });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  getAllBookings,
  transitionBookingStatus,
  assignProfessional
};

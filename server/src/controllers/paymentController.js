const prisma = require('../config/db');
const { z } = require('zod');
const { emitToUser } = require('../sockets/socket');
const { canTransition, STATUSES } = require('../logic/bookingStateMachine');

const initiatePaymentSchema = z.object({
  bookingId: z.string().min(1, 'bookingId is required'),
  method: z.enum(['CASH', 'MOCK', 'ESEWA', 'KHALTI']),
  amount: z.preprocess(
    (val) => (typeof val === 'string' ? parseFloat(val) : val),
    z.number().positive('Amount must be positive')
  )
});

// Deterministic-enough mock transaction reference (Date/Math.random allowed in server runtime)
const mockRef = (prefix) => `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e6)}`;

/**
 * Transition a booking COMPLETED → PAID as SYSTEM, writing history + notifying parties.
 * Assumes the caller has already created/settled the Payment row.
 */
const settleBookingToPaid = async (tx, booking, changedBy) => {
  const check = canTransition(booking.status, STATUSES.PAID, 'SYSTEM');
  if (!check.valid) {
    const err = new Error(check.reason);
    err.status = 400;
    throw err;
  }
  await tx.booking.update({ where: { id: booking.id }, data: { status: STATUSES.PAID } });
  await tx.bookingStatusHistory.create({
    data: {
      bookingId: booking.id,
      fromStatus: booking.status,
      toStatus: STATUSES.PAID,
      changedBy
    }
  });
};

// POST /api/payments (CUSTOMER only)
const initiatePayment = async (req, res, next) => {
  try {
    const data = initiatePaymentSchema.parse(req.body);

    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId },
      include: { professional: { select: { userId: true } } }
    });

    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.customerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only pay for your own bookings' });
    }
    if (booking.status !== STATUSES.COMPLETED) {
      return res.status(400).json({ error: 'Only completed bookings can be paid for' });
    }

    // Immediate settlement methods
    if (data.method === 'CASH' || data.method === 'MOCK') {
      const payment = await prisma.$transaction(async (tx) => {
        const created = await tx.payment.create({
          data: {
            bookingId: booking.id,
            amount: data.amount,
            method: data.method,
            status: 'COMPLETED',
            transactionRef: mockRef(data.method),
            paidAt: new Date()
          }
        });
        await settleBookingToPaid(tx, booking, 'SYSTEM');
        return created;
      });

      emitToUser(booking.customerId, 'booking:status_updated', {
        bookingId: booking.id,
        status: STATUSES.PAID
      });
      if (booking.professional?.userId) {
        emitToUser(booking.professional.userId, 'booking:status_updated', {
          bookingId: booking.id,
          status: STATUSES.PAID
        });
      }

      return res.status(201).json({ message: 'Payment completed', payment });
    }

    // Gateway methods (ESEWA/KHALTI): create a PENDING payment and return a mock redirect
    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: data.amount,
        method: data.method,
        status: 'PENDING',
        transactionRef: mockRef(data.method)
      }
    });

    const redirectUrl = `${req.protocol}://${req.get('host')}/api/payments/${data.method.toLowerCase()}/callback?ref=${payment.transactionRef}&status=success`;

    res.status(201).json({
      message: `${data.method} payment initiated`,
      payment,
      redirectUrl
    });
  } catch (error) {
    next(error);
  }
};

// POST/GET /api/payments/esewa/callback (gateway callback stub)
const esewaCallback = async (req, res, next) => {
  try {
    const ref = req.query.ref || req.body.ref;
    const status = req.query.status || req.body.status || 'success';

    if (!ref) return res.status(400).json({ error: 'Missing transaction reference' });

    const payment = await prisma.payment.findUnique({
      where: { transactionRef: ref },
      include: { booking: { include: { professional: { select: { userId: true } } } } }
    });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    if (payment.status === 'COMPLETED') {
      return res.json({ message: 'Payment already completed', payment });
    }

    if (status !== 'success') {
      const failed = await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' }
      });
      return res.json({ message: 'Payment failed', payment: failed });
    }

    const booking = payment.booking;
    const settled = await prisma.$transaction(async (tx) => {
      const updated = await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'COMPLETED', paidAt: new Date() }
      });
      if (booking.status === STATUSES.COMPLETED) {
        await settleBookingToPaid(tx, booking, 'SYSTEM');
      }
      return updated;
    });

    emitToUser(booking.customerId, 'booking:status_updated', {
      bookingId: booking.id,
      status: STATUSES.PAID
    });
    if (booking.professional?.userId) {
      emitToUser(booking.professional.userId, 'booking:status_updated', {
        bookingId: booking.id,
        status: STATUSES.PAID
      });
    }

    res.json({ message: 'Payment completed', payment: settled });
  } catch (error) {
    next(error);
  }
};

// GET /api/payments/booking/:bookingId
const getPaymentForBooking = async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.bookingId },
      select: { customerId: true }
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.customerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to view these payments' });
    }

    const payments = await prisma.payment.findMany({
      where: { bookingId: req.params.bookingId },
      orderBy: { id: 'desc' }
    });
    res.json(payments);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  initiatePayment,
  esewaCallback,
  getPaymentForBooking
};

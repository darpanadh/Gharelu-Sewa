const prisma = require('../config/db');
const { emitToUser, emitToRole } = require('../sockets/socket');
const { STATUSES } = require('../logic/bookingStateMachine');
const { findBestProfessional } = require('../logic/matchingService');

/**
 * Background worker that auto-declines bookings a professional has left sitting
 * in PROFESSIONAL_ASSIGNED beyond the accept-timeout, then attempts to re-match.
 *
 * Flow per stale booking (all as SYSTEM):
 *   PROFESSIONAL_ASSIGNED → DECLINED → RE_MATCHING → (PROFESSIONAL_ASSIGNED | stays RE_MATCHING)
 */

const TIMEOUT_MINUTES = parseInt(process.env.BOOKING_ACCEPT_TIMEOUT_MINUTES, 10) || 30;
const INTERVAL_MS = 60 * 1000; // every 60 seconds

let timer = null;

const notify = async (userId, type, message) => {
  const n = await prisma.notification.create({ data: { userId, type, message } });
  emitToUser(userId, 'notification:new', n);
};

const processStaleBookings = async () => {
  try {
    const cutoff = new Date(Date.now() - TIMEOUT_MINUTES * 60 * 1000);

    const stale = await prisma.booking.findMany({
      where: {
        status: STATUSES.PROFESSIONAL_ASSIGNED,
        updatedAt: { lt: cutoff }
      },
      include: {
        professional: { select: { userId: true } },
        category: { select: { name: true } },
        ward: { select: { wardName: true } }
      }
    });

    for (const booking of stale) {
      // 1. Auto-decline + move to RE_MATCHING in one transaction
      await prisma.$transaction(async (tx) => {
        await tx.bookingStatusHistory.create({
          data: {
            bookingId: booking.id,
            fromStatus: STATUSES.PROFESSIONAL_ASSIGNED,
            toStatus: STATUSES.DECLINED,
            changedBy: booking.professional?.userId || 'SYSTEM'
          }
        });
        await tx.bookingStatusHistory.create({
          data: {
            bookingId: booking.id,
            fromStatus: STATUSES.DECLINED,
            toStatus: STATUSES.RE_MATCHING,
            changedBy: 'SYSTEM'
          }
        });
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: STATUSES.RE_MATCHING, professionalId: null }
        });
      });

      // 2. Attempt auto re-assignment
      const match = await findBestProfessional(booking);

      if (match) {
        await prisma.$transaction(async (tx) => {
          await tx.booking.update({
            where: { id: booking.id },
            data: { professionalId: match.id, status: STATUSES.PROFESSIONAL_ASSIGNED }
          });
          await tx.bookingStatusHistory.create({
            data: {
              bookingId: booking.id,
              fromStatus: STATUSES.RE_MATCHING,
              toStatus: STATUSES.PROFESSIONAL_ASSIGNED,
              changedBy: 'SYSTEM'
            }
          });
        });

        await notify(
          match.user.id,
          'BOOKING_NEW',
          `You have been auto-assigned a ${booking.category.name} job in ${booking.ward.wardName}`
        );
        await notify(
          booking.customerId,
          'BOOKING_STATUS',
          `Your ${booking.category.name} booking was re-assigned to ${match.user.name}`
        );
        emitToUser(booking.customerId, 'booking:status_updated', {
          bookingId: booking.id,
          status: STATUSES.PROFESSIONAL_ASSIGNED
        });
        emitToUser(match.user.id, 'booking:status_updated', {
          bookingId: booking.id,
          status: STATUSES.PROFESSIONAL_ASSIGNED
        });
      } else {
        // No candidate — leave in RE_MATCHING and alert admins to intervene
        await notify(
          booking.customerId,
          'BOOKING_STATUS',
          `We're finding a new professional for your ${booking.category.name} booking`
        );
        emitToRole('ADMIN', 'booking:needs_matching', {
          bookingId: booking.id,
          category: booking.category.name,
          ward: booking.ward.wardName
        });
      }

      console.log(`[TimeoutWorker] Re-processed stale booking ${booking.id}`);
    }
  } catch (error) {
    console.error('[TimeoutWorker] Error processing stale bookings:', error.message);
  }
};

const startBookingTimeoutWorker = () => {
  if (timer) return timer;
  console.log(`[TimeoutWorker] Started (timeout=${TIMEOUT_MINUTES}m, interval=60s)`);
  timer = setInterval(processStaleBookings, INTERVAL_MS);
  // Don't keep the event loop alive solely for this timer
  if (timer.unref) timer.unref();
  return timer;
};

const stopBookingTimeoutWorker = () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
};

module.exports = {
  startBookingTimeoutWorker,
  stopBookingTimeoutWorker,
  processStaleBookings
};

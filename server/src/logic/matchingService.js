const prisma = require('../config/db');

/**
 * Matching Service
 * ================
 * Pure-ish selection logic for auto-assigning professionals to bookings.
 * Kept separate from the controller so it can be reused by the background
 * timeout worker (re-matching) and by admin-triggered auto-assign.
 */

/**
 * Find the best available professional for a given booking.
 *
 * Candidate criteria:
 *   - verificationStatus === "APPROVED"
 *   - serves the booking's category (ProfessionalCategory)
 *   - serves the booking's ward (ProfessionalWard)
 *   - has NOT previously declined this booking
 *   - the professional's user account is active
 *
 * Ranking:
 *   - highest avgRating first
 *   - tiebreaker: fewest currently active bookings
 *
 * @param {{ id: string, categoryId: string, wardId: string }} booking
 * @returns {Promise<import('@prisma/client').Professional | null>}
 */
const findBestProfessional = async (booking) => {
  // Professionals who have already declined this specific booking are excluded.
  const declinedHistory = await prisma.bookingStatusHistory.findMany({
    where: { bookingId: booking.id, toStatus: 'DECLINED' },
    select: { changedBy: true }
  });
  const declinedUserIds = declinedHistory.map((h) => h.changedBy);

  const candidates = await prisma.professional.findMany({
    where: {
      verificationStatus: 'APPROVED',
      categories: { some: { categoryId: booking.categoryId } },
      wards: { some: { wardId: booking.wardId } },
      // Active account + exclude professionals who previously declined this booking
      user: {
        isActive: true,
        id: { notIn: declinedUserIds.length ? declinedUserIds : ['__none__'] }
      }
    },
    include: {
      user: { select: { id: true, name: true } },
      _count: {
        select: {
          bookings: {
            where: {
              status: { in: ['PROFESSIONAL_ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'] }
            }
          }
        }
      }
    }
  });

  if (candidates.length === 0) return null;

  // Sort: highest rating, then fewest active bookings
  candidates.sort((a, b) => {
    if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
    return a._count.bookings - b._count.bookings;
  });

  return candidates[0];
};

module.exports = { findBestProfessional };

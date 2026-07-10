/**
 * Booking State Machine
 * =====================
 * Pure, side-effect-free state machine governing booking status transitions.
 *
 * Statuses:
 *   REQUESTED             → Customer created the booking request
 *   PROFESSIONAL_ASSIGNED  → Admin/system assigned a professional
 *   ACCEPTED              → Professional accepted the assignment
 *   DECLINED              → Professional declined the assignment
 *   RE_MATCHING           → System is looking for a new professional after decline
 *   CANCELLED             → Customer or admin cancelled the booking
 *   IN_PROGRESS           → Professional has started the work
 *   COMPLETED             → Professional marked the work as done
 *   PAID                  → Payment has been confirmed
 *   CLOSED                → Booking fully closed (after review period)
 */

const STATUSES = Object.freeze({
  REQUESTED: 'REQUESTED',
  PROFESSIONAL_ASSIGNED: 'PROFESSIONAL_ASSIGNED',
  ACCEPTED: 'ACCEPTED',
  DECLINED: 'DECLINED',
  RE_MATCHING: 'RE_MATCHING',
  CANCELLED: 'CANCELLED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  PAID: 'PAID',
  CLOSED: 'CLOSED',
});

/**
 * Transition table: maps fromStatus → array of { toStatus, allowedRoles }
 *
 * allowedRoles: which actor roles can trigger the transition.
 *   - CUSTOMER
 *   - PROFESSIONAL
 *   - ADMIN
 *   - SYSTEM (for automated transitions like re-matching)
 */
const TRANSITIONS = Object.freeze({
  [STATUSES.REQUESTED]: [
    { toStatus: STATUSES.PROFESSIONAL_ASSIGNED, allowedRoles: ['ADMIN', 'SYSTEM'] },
    { toStatus: STATUSES.CANCELLED, allowedRoles: ['CUSTOMER', 'ADMIN'] },
  ],

  [STATUSES.PROFESSIONAL_ASSIGNED]: [
    { toStatus: STATUSES.ACCEPTED, allowedRoles: ['PROFESSIONAL'] },
    { toStatus: STATUSES.DECLINED, allowedRoles: ['PROFESSIONAL'] },
    { toStatus: STATUSES.CANCELLED, allowedRoles: ['CUSTOMER', 'ADMIN'] },
  ],

  [STATUSES.ACCEPTED]: [
    { toStatus: STATUSES.IN_PROGRESS, allowedRoles: ['PROFESSIONAL'] },
    { toStatus: STATUSES.CANCELLED, allowedRoles: ['CUSTOMER', 'ADMIN'] },
  ],

  [STATUSES.DECLINED]: [
    { toStatus: STATUSES.RE_MATCHING, allowedRoles: ['ADMIN', 'SYSTEM'] },
    { toStatus: STATUSES.CANCELLED, allowedRoles: ['CUSTOMER', 'ADMIN'] },
  ],

  [STATUSES.RE_MATCHING]: [
    { toStatus: STATUSES.PROFESSIONAL_ASSIGNED, allowedRoles: ['ADMIN', 'SYSTEM'] },
    { toStatus: STATUSES.CANCELLED, allowedRoles: ['CUSTOMER', 'ADMIN'] },
  ],

  [STATUSES.IN_PROGRESS]: [
    { toStatus: STATUSES.COMPLETED, allowedRoles: ['PROFESSIONAL'] },
    { toStatus: STATUSES.CANCELLED, allowedRoles: ['ADMIN'] }, // Only admin can cancel mid-work
  ],

  [STATUSES.COMPLETED]: [
    { toStatus: STATUSES.PAID, allowedRoles: ['SYSTEM', 'ADMIN'] },
  ],

  [STATUSES.PAID]: [
    { toStatus: STATUSES.CLOSED, allowedRoles: ['SYSTEM', 'ADMIN'] },
  ],

  // Terminal states — no transitions out
  [STATUSES.CANCELLED]: [],
  [STATUSES.CLOSED]: [],
});

/**
 * Check if a given transition is valid.
 *
 * @param {string} fromStatus  - Current booking status
 * @param {string} toStatus    - Desired next status
 * @param {string} actorRole   - The role of the user attempting the transition
 * @returns {{ valid: boolean, reason?: string }}
 */
const canTransition = (fromStatus, toStatus, actorRole) => {
  // Validate statuses exist
  if (!STATUSES[fromStatus]) {
    return { valid: false, reason: `Unknown current status: "${fromStatus}"` };
  }
  if (!STATUSES[toStatus]) {
    return { valid: false, reason: `Unknown target status: "${toStatus}"` };
  }

  // Get allowed transitions from current status
  const allowed = TRANSITIONS[fromStatus];
  if (!allowed || allowed.length === 0) {
    return {
      valid: false,
      reason: `Status "${fromStatus}" is a terminal state — no transitions allowed`,
    };
  }

  // Find the specific transition
  const transition = allowed.find((t) => t.toStatus === toStatus);
  if (!transition) {
    const possibleTargets = allowed.map((t) => t.toStatus).join(', ');
    return {
      valid: false,
      reason: `Cannot transition from "${fromStatus}" to "${toStatus}". Valid targets: [${possibleTargets}]`,
    };
  }

  // Verify actor role authorization
  if (!transition.allowedRoles.includes(actorRole)) {
    return {
      valid: false,
      reason: `Role "${actorRole}" is not allowed to transition from "${fromStatus}" to "${toStatus}". Allowed roles: [${transition.allowedRoles.join(', ')}]`,
    };
  }

  return { valid: true };
};

/**
 * Get all valid next statuses for a given current status and actor role.
 *
 * @param {string} fromStatus  - Current booking status
 * @param {string} actorRole   - The role of the user
 * @returns {string[]}         - Array of valid target statuses
 */
const getAvailableTransitions = (fromStatus, actorRole) => {
  const allowed = TRANSITIONS[fromStatus];
  if (!allowed) return [];

  return allowed
    .filter((t) => t.allowedRoles.includes(actorRole))
    .map((t) => t.toStatus);
};

/**
 * Check if a status is terminal (no further transitions possible).
 * @param {string} status
 * @returns {boolean}
 */
const isTerminal = (status) => {
  const allowed = TRANSITIONS[status];
  return !allowed || allowed.length === 0;
};

module.exports = {
  STATUSES,
  TRANSITIONS,
  canTransition,
  getAvailableTransitions,
  isTerminal,
};

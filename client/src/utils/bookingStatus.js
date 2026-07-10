/**
 * Client-side mirror of the booking status metadata + role transition helpers.
 * Kept in sync with server/src/logic/bookingStateMachine.js for UI affordances.
 * The server remains the source of truth; these only drive what buttons render.
 */

export const STATUS_META = {
  REQUESTED: { label: 'Requested', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400' },
  PROFESSIONAL_ASSIGNED: { label: 'Assigned', badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30', dot: 'bg-blue-400' },
  ACCEPTED: { label: 'Accepted', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30', dot: 'bg-cyan-400' },
  DECLINED: { label: 'Declined', badge: 'bg-orange-500/15 text-orange-300 border-orange-500/30', dot: 'bg-orange-400' },
  RE_MATCHING: { label: 'Re-matching', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30', dot: 'bg-purple-400' },
  IN_PROGRESS: { label: 'In Progress', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30', dot: 'bg-indigo-400' },
  COMPLETED: { label: 'Completed', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
  PAID: { label: 'Paid', badge: 'bg-green-500/15 text-green-300 border-green-500/30', dot: 'bg-green-400' },
  CANCELLED: { label: 'Cancelled', badge: 'bg-red-500/15 text-red-300 border-red-500/30', dot: 'bg-red-400' },
  CLOSED: { label: 'Closed', badge: 'bg-gray-500/15 text-gray-300 border-gray-500/30', dot: 'bg-gray-400' }
};

export const statusMeta = (status) =>
  STATUS_META[status] || { label: status, badge: 'bg-gray-500/15 text-gray-300 border-gray-500/30', dot: 'bg-gray-400' };

// Actions a CUSTOMER can take on a booking (excluding payment/review, handled separately).
export const customerActions = (status) => {
  const canCancel = ['REQUESTED', 'PROFESSIONAL_ASSIGNED', 'ACCEPTED'].includes(status);
  const actions = [];
  if (canCancel) actions.push({ label: 'Cancel', toStatus: 'CANCELLED', variant: 'danger' });
  return actions;
};

// Actions the assigned PROFESSIONAL can take.
export const professionalActions = (status) => {
  switch (status) {
    case 'PROFESSIONAL_ASSIGNED':
      return [
        { label: 'Accept', toStatus: 'ACCEPTED', variant: 'primary' },
        { label: 'Decline', toStatus: 'DECLINED', variant: 'danger' }
      ];
    case 'ACCEPTED':
      return [{ label: 'Start Work', toStatus: 'IN_PROGRESS', variant: 'primary' }];
    case 'IN_PROGRESS':
      return [{ label: 'Mark Complete', toStatus: 'COMPLETED', variant: 'success' }];
    default:
      return [];
  }
};

export const isReviewable = (status) => ['COMPLETED', 'PAID', 'CLOSED'].includes(status);
export const isPayable = (status) => status === 'COMPLETED';

export const formatDateTime = (value) => {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  } catch {
    return value;
  }
};

export const formatNpr = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString('en-IN')}`;

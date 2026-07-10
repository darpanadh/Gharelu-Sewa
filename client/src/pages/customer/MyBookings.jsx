import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CreditCard, Star, ChevronDown, User2, MapPin, CalendarClock, RefreshCw } from 'lucide-react';
import PageShell from '../../components/PageShell';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import ReviewForm from '../../components/ReviewForm';
import {
  statusMeta,
  customerActions,
  isReviewable,
  isPayable,
  formatDateTime,
  formatNpr
} from '../../utils/bookingStatus';

const BookingCard = ({ booking, onAction, onReviewed }) => {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const meta = statusMeta(booking.status);
  const actions = customerActions(booking.status);
  const hasReview = booking.reviews && booking.reviews.length > 0;

  const doAction = async (toStatus) => {
    setBusy(true);
    await onAction(booking.id, toStatus);
    setBusy(false);
  };

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-white">{booking.category?.name}</h3>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>{meta.label}</span>
          </div>
          <div className="mt-2 space-y-1 text-sm text-gray-400">
            <p className="flex items-center gap-2"><CalendarClock className="w-4 h-4 text-gray-500" /> {formatDateTime(booking.scheduledTime)}</p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-500" /> Ward {booking.ward?.wardNumber} — {booking.ward?.wardName}</p>
            <p className="flex items-center gap-2">
              <User2 className="w-4 h-4 text-gray-500" />
              {booking.professional?.user?.name || <span className="text-gray-600">Awaiting assignment</span>}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-lg font-display font-bold text-white">{formatNpr(booking.price)}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 mt-4 flex-wrap">
        {actions.map((a) => (
          <button
            key={a.toStatus}
            disabled={busy}
            onClick={() => doAction(a.toStatus)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 disabled:opacity-50 transition-all"
          >
            {a.label}
          </button>
        ))}
        {isPayable(booking.status) && (
          <Link
            to={`/customer/checkout/${booking.id}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all"
          >
            <CreditCard className="w-3.5 h-3.5" /> Pay Now
          </Link>
        )}
        <button
          onClick={() => setExpanded((x) => !x)}
          className="ml-auto flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors"
        >
          Timeline <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Timeline */}
      {expanded && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-sm text-gray-400 mb-2">{booking.description}</p>
          <div className="space-y-2">
            {(booking.history || []).map((h) => (
              <div key={h.id} className="flex items-center gap-3 text-xs">
                <span className={`w-2 h-2 rounded-full ${statusMeta(h.toStatus).dot}`} />
                <span className="text-gray-300">{statusMeta(h.toStatus).label}</span>
                <span className="text-gray-600 ml-auto">{formatDateTime(h.changedAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review */}
      {isReviewable(booking.status) && !hasReview && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400" /> Leave a review
          </p>
          <ReviewForm bookingId={booking.id} onSubmitted={() => onReviewed(booking.id)} />
        </div>
      )}
      {isReviewable(booking.status) && hasReview && (
        <p className="mt-3 text-xs text-emerald-400 flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> You reviewed this booking
        </p>
      )}
    </div>
  );
};

const MyBookings = () => {
  const { socket } = useSocket();
  const { success, error } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/bookings/mine');
      setBookings(res.data);
    } catch (err) {
      error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => load();
    socket.on('booking:status_updated', refresh);
    return () => socket.off('booking:status_updated', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  const handleAction = async (id, toStatus) => {
    try {
      const res = await api.patch(`/bookings/${id}/status`, { status: toStatus });
      setBookings((prev) => prev.map((b) => (b.id === id ? res.data.booking : b)));
      success(`Booking ${statusMeta(toStatus).label.toLowerCase()}`);
    } catch (err) {
      error(err.response?.data?.error || 'Action failed');
    }
  };

  const handleReviewed = (id) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, reviews: [{ id: 'new' }] } : b)));
  };

  return (
    <PageShell>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">My Bookings</h1>
          <p className="text-gray-400 mt-1">Track and manage all your service requests</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-all">
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            to="/customer/bookings/new"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all"
          >
            <Plus className="w-4 h-4" /> New
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="glass-card rounded-2xl h-40 animate-pulse" />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <CalendarClock className="w-12 h-12 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400 mb-4">You haven't made any bookings yet.</p>
          <Link to="/customer/bookings/new" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-all">
            <Plus className="w-4 h-4" /> Create a Booking
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings.map((b) => (
            <BookingCard key={b.id} booking={b} onAction={handleAction} onReviewed={handleReviewed} />
          ))}
        </div>
      )}
    </PageShell>
  );
};

export default MyBookings;

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, CalendarClock, CheckCircle2, Activity, ArrowRight } from 'lucide-react';
import PageShell from '../../components/PageShell';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import { statusMeta, formatDateTime, formatNpr } from '../../utils/bookingStatus';

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="glass-card rounded-2xl p-5">
    <div className="flex items-center justify-between">
      <div className={`p-2.5 rounded-xl ${accent}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
    <p className="text-3xl font-display font-bold text-white mt-3">{value}</p>
    <p className="text-sm text-gray-400 mt-1">{label}</p>
  </div>
);

const CustomerDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/bookings/mine');
      setBookings(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => load();
    socket.on('booking:status_updated', refresh);
    return () => socket.off('booking:status_updated', refresh);
  }, [socket]);

  const activeStatuses = ['REQUESTED', 'PROFESSIONAL_ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'RE_MATCHING'];
  const stats = {
    total: bookings.length,
    active: bookings.filter((b) => activeStatuses.includes(b.status)).length,
    completed: bookings.filter((b) => ['COMPLETED', 'PAID', 'CLOSED'].includes(b.status)).length
  };
  const recent = bookings.slice(0, 4);

  return (
    <PageShell>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Welcome back, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-400 mt-1">Manage your home service bookings</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/customer/search"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-all hover:-translate-y-0.5"
          >
            <Search className="w-4 h-4" /> Find Pros
          </Link>
          <Link
            to="/customer/bookings/new"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4" /> New Booking
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard icon={CalendarClock} label="Total Bookings" value={stats.total} accent="bg-indigo-500/15 text-indigo-300" />
        <StatCard icon={Activity} label="Active" value={stats.active} accent="bg-amber-500/15 text-amber-300" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} accent="bg-emerald-500/15 text-emerald-300" />
      </div>

      {/* Recent bookings */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-semibold text-white">Recent Bookings</h2>
        <Link to="/customer/bookings" className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
          View all <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card rounded-xl h-20 animate-pulse" />
          ))}
        </div>
      ) : recent.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <CalendarClock className="w-10 h-10 mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400">No bookings yet.</p>
          <Link to="/customer/bookings/new" className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-all">
            <Plus className="w-4 h-4" /> Create your first booking
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {recent.map((b) => {
            const meta = statusMeta(b.status);
            return (
              <Link
                key={b.id}
                to="/customer/bookings"
                className="glass-card rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-100 truncate">{b.category?.name}</p>
                  <p className="text-sm text-gray-500 truncate">
                    {formatDateTime(b.scheduledTime)} · {b.ward?.wardName}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-gray-300 hidden sm:block">{formatNpr(b.price)}</span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${meta.badge}`}>{meta.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </PageShell>
  );
};

export default CustomerDashboard;

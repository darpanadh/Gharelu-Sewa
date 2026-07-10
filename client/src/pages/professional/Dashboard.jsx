import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Clock, CheckCircle2, Banknote, ArrowRight, ShieldAlert, ShieldCheck, Inbox } from 'lucide-react';
import PageShell from '../../components/PageShell';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import { statusMeta, formatDateTime, formatNpr } from '../../utils/bookingStatus';

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="glass-card rounded-2xl p-5">
    <div className={`p-2.5 rounded-xl w-fit ${accent}`}>
      <Icon className="w-5 h-5" />
    </div>
    <p className="text-3xl font-display font-bold text-white mt-3">{value}</p>
    <p className="text-sm text-gray-400 mt-1">{label}</p>
  </div>
);

const ProfessionalDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/bookings/mine');
      setJobs(res.data);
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
    socket.on('notification:new', refresh);
    return () => {
      socket.off('booking:status_updated', refresh);
      socket.off('notification:new', refresh);
    };
  }, [socket]);

  const pending = jobs.filter((j) => j.status === 'PROFESSIONAL_ASSIGNED');
  const active = jobs.filter((j) => ['ACCEPTED', 'IN_PROGRESS'].includes(j.status));
  const completed = jobs.filter((j) => ['COMPLETED', 'PAID', 'CLOSED'].includes(j.status));
  const earnings = jobs
    .filter((j) => ['PAID', 'CLOSED'].includes(j.status))
    .reduce((sum, j) => sum + (j.price || 0), 0);

  const notVerified = user?.verificationStatus && user.verificationStatus !== 'APPROVED';

  return (
    <PageShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Hello, {user?.name?.split(' ')[0]} 👷
          </h1>
          <p className="text-gray-400 mt-1">Your job overview</p>
        </div>
        <Link
          to="/professional/jobs"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5"
        >
          <Briefcase className="w-4 h-4" /> Manage Jobs
        </Link>
      </div>

      {/* Verification banner */}
      {notVerified && (
        <div className="glass-panel rounded-xl p-4 mb-6 flex items-center gap-3 border border-amber-500/30">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-sm text-amber-200">
            Your profile is <strong>{user.verificationStatus}</strong>. You'll start receiving jobs once an admin approves your account.
          </p>
        </div>
      )}
      {user?.verificationStatus === 'APPROVED' && (
        <div className="glass-panel rounded-xl p-4 mb-6 flex items-center gap-3 border border-emerald-500/20">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-sm text-emerald-200">Your account is verified — you're eligible for job assignments.</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Inbox} label="Pending" value={pending.length} accent="bg-blue-500/15 text-blue-300" />
        <StatCard icon={Clock} label="Active" value={active.length} accent="bg-indigo-500/15 text-indigo-300" />
        <StatCard icon={CheckCircle2} label="Completed" value={completed.length} accent="bg-emerald-500/15 text-emerald-300" />
        <StatCard icon={Banknote} label="Earnings" value={formatNpr(earnings)} accent="bg-green-500/15 text-green-300" />
      </div>

      {/* Incoming jobs */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-semibold text-white">Incoming Jobs</h2>
        <Link to="/professional/jobs" className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
          View all <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-3">{[1, 2].map((i) => <div key={i} className="glass-card rounded-xl h-20 animate-pulse" />)}</div>
      ) : pending.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <Inbox className="w-10 h-10 mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400">No incoming job requests right now.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {pending.map((j) => {
            const meta = statusMeta(j.status);
            return (
              <Link key={j.id} to="/professional/jobs" className="glass-card rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-gray-100 truncate">{j.category?.name}</p>
                  <p className="text-sm text-gray-500 truncate">{formatDateTime(j.scheduledTime)} · {j.ward?.wardName}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-gray-300 hidden sm:block">{formatNpr(j.price)}</span>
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

export default ProfessionalDashboard;

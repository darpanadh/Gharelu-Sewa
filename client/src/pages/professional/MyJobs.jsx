import React, { useState, useEffect } from 'react';
import { Briefcase, MapPin, CalendarClock, User2, RefreshCw, Inbox } from 'lucide-react';
import PageShell from '../../components/PageShell';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { statusMeta, professionalActions, formatDateTime, formatNpr } from '../../utils/bookingStatus';

const variantClass = {
  primary: 'bg-indigo-600 hover:bg-indigo-500 text-white',
  success: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  danger: 'bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300'
};

const JobCard = ({ job, onAction }) => {
  const [busy, setBusy] = useState(false);
  const meta = statusMeta(job.status);
  const actions = professionalActions(job.status);

  const doAction = async (toStatus) => {
    setBusy(true);
    await onAction(job.id, toStatus);
    setBusy(false);
  };

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-white">{job.category?.name}</h3>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>{meta.label}</span>
          </div>
          <div className="mt-2 space-y-1 text-sm text-gray-400">
            <p className="flex items-center gap-2"><CalendarClock className="w-4 h-4 text-gray-500" /> {formatDateTime(job.scheduledTime)}</p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-500" /> {job.address}, Ward {job.ward?.wardNumber}</p>
            <p className="flex items-center gap-2"><User2 className="w-4 h-4 text-gray-500" /> {job.customer?.name} · {job.customer?.phone}</p>
          </div>
          <p className="text-sm text-gray-500 mt-2">{job.description}</p>
        </div>
        <p className="text-lg font-display font-bold text-white shrink-0">{formatNpr(job.price)}</p>
      </div>

      {actions.length > 0 && (
        <div className="flex items-center gap-2 mt-4">
          {actions.map((a) => (
            <button
              key={a.toStatus}
              disabled={busy}
              onClick={() => doAction(a.toStatus)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50 transition-all ${variantClass[a.variant]}`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const Section = ({ title, jobs, onAction, empty }) => (
  <div className="mb-8">
    <h2 className="text-lg font-display font-semibold text-white mb-3 flex items-center gap-2">
      {title} <span className="text-sm text-gray-500 font-normal">({jobs.length})</span>
    </h2>
    {jobs.length === 0 ? (
      <div className="glass-card rounded-xl p-6 text-center text-sm text-gray-500">{empty}</div>
    ) : (
      <div className="grid gap-4">{jobs.map((j) => <JobCard key={j.id} job={j} onAction={onAction} />)}</div>
    )}
  </div>
);

const MyJobs = () => {
  const { socket } = useSocket();
  const { success, error } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/bookings/mine');
      setJobs(res.data);
    } catch (err) {
      error('Failed to load jobs');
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
    socket.on('notification:new', refresh);
    return () => {
      socket.off('booking:status_updated', refresh);
      socket.off('notification:new', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  const handleAction = async (id, toStatus) => {
    try {
      const res = await api.patch(`/bookings/${id}/status`, { status: toStatus });
      setJobs((prev) => prev.map((j) => (j.id === id ? res.data.booking : j)));
      success(`Job ${statusMeta(toStatus).label.toLowerCase()}`);
    } catch (err) {
      error(err.response?.data?.error || 'Action failed');
    }
  };

  const incoming = jobs.filter((j) => j.status === 'PROFESSIONAL_ASSIGNED');
  const active = jobs.filter((j) => ['ACCEPTED', 'IN_PROGRESS'].includes(j.status));
  const past = jobs.filter((j) => ['COMPLETED', 'PAID', 'CLOSED', 'DECLINED', 'CANCELLED'].includes(j.status));

  return (
    <PageShell>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white flex items-center gap-2">
            <Briefcase className="w-7 h-7 text-indigo-400" /> My Jobs
          </h1>
          <p className="text-gray-400 mt-1">Accept, track, and complete your assignments</p>
        </div>
        <button onClick={load} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-all">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4">{[1, 2, 3].map((i) => <div key={i} className="glass-card rounded-2xl h-40 animate-pulse" />)}</div>
      ) : jobs.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <Inbox className="w-12 h-12 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400">No jobs assigned yet. Approved professionals receive assignments from admins.</p>
        </div>
      ) : (
        <>
          <Section title="Incoming Requests" jobs={incoming} onAction={handleAction} empty="No new requests." />
          <Section title="Active Jobs" jobs={active} onAction={handleAction} empty="No active jobs." />
          <Section title="History" jobs={past} onAction={handleAction} empty="No past jobs." />
        </>
      )}
    </PageShell>
  );
};

export default MyJobs;

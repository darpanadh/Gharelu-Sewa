import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Wallet, Banknote, Smartphone, CheckCircle2, Loader2 } from 'lucide-react';
import PageShell from '../../components/PageShell';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatNpr, formatDateTime } from '../../utils/bookingStatus';

const METHODS = [
  { key: 'CASH', label: 'Cash on Service', desc: 'Pay the professional directly', icon: Banknote },
  { key: 'MOCK', label: 'Online (Mock)', desc: 'Instant simulated online payment', icon: Wallet },
  { key: 'ESEWA', label: 'eSewa (Sandbox)', desc: 'Redirect-style gateway simulation', icon: Smartphone }
];

const Checkout = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('CASH');
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/bookings/${bookingId}`);
        setBooking(res.data);
      } catch (err) {
        error('Failed to load booking');
        navigate('/customer/bookings');
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId]);

  const handlePay = async () => {
    setProcessing(true);
    try {
      const res = await api.post('/payments', { bookingId, method, amount: booking.price });

      // eSewa gateway: follow the mock callback to complete
      if (res.data.redirectUrl && res.data.payment?.status === 'PENDING') {
        const ref = res.data.payment.transactionRef;
        await api.get(`/payments/esewa/callback?ref=${ref}&status=success`);
      }

      setDone(true);
      success('Payment successful!');
      setTimeout(() => navigate('/customer/bookings'), 1800);
    } catch (err) {
      error(err.response?.data?.error || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <div className="max-w-lg mx-auto glass-card rounded-2xl h-96 animate-pulse" />
      </PageShell>
    );
  }

  if (done) {
    return (
      <PageShell>
        <div className="max-w-lg mx-auto glass-panel rounded-2xl p-10 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-9 h-9 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-display font-bold text-white">Payment Confirmed</h2>
          <p className="text-gray-400 mt-2">Your {booking.category?.name} booking is now marked as paid.</p>
          <p className="text-3xl font-display font-bold text-white mt-4">{formatNpr(booking.price)}</p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="max-w-lg mx-auto">
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mb-1">Checkout</h1>
        <p className="text-gray-400 mb-6">Complete payment for your service</p>

        {/* Summary */}
        <div className="glass-panel rounded-2xl p-5 mb-5 space-y-2">
          <div className="flex justify-between text-sm"><span className="text-gray-400">Service</span><span className="text-gray-100 font-medium">{booking.category?.name}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-400">Professional</span><span className="text-gray-100">{booking.professional?.user?.name || '—'}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-400">Scheduled</span><span className="text-gray-100">{formatDateTime(booking.scheduledTime)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-400">Ward</span><span className="text-gray-100">{booking.ward?.wardName}</span></div>
          <div className="border-t border-white/10 pt-2 mt-2 flex justify-between items-center">
            <span className="text-gray-300 font-medium">Total</span>
            <span className="text-2xl font-display font-bold text-white">{formatNpr(booking.price)}</span>
          </div>
        </div>

        {/* Payment methods */}
        <p className="text-sm font-medium text-gray-300 mb-2">Payment Method</p>
        <div className="space-y-2 mb-6">
          {METHODS.map((m) => {
            const Icon = m.icon;
            const selected = method === m.key;
            return (
              <button
                key={m.key}
                onClick={() => setMethod(m.key)}
                className={`w-full flex items-center gap-3 p-4 rounded-xl border text-left transition-all ${
                  selected ? 'bg-indigo-600/15 border-indigo-500/40' : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className={`p-2 rounded-lg ${selected ? 'bg-indigo-500/20 text-indigo-300' : 'bg-white/5 text-gray-400'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-100">{m.label}</p>
                  <p className="text-xs text-gray-500">{m.desc}</p>
                </div>
                <span className={`w-4 h-4 rounded-full border-2 ${selected ? 'border-indigo-400 bg-indigo-400' : 'border-gray-600'}`} />
              </button>
            );
          })}
        </div>

        <button
          onClick={handlePay}
          disabled={processing}
          className="w-full flex justify-center items-center gap-2 py-3.5 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/25 disabled:opacity-50 transition-all"
        >
          {processing ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
          {processing ? 'Processing…' : `Pay ${formatNpr(booking.price)}`}
        </button>
      </div>
    </PageShell>
  );
};

export default Checkout;

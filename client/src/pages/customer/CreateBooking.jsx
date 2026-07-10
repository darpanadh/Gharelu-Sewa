import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Tag, MapPin, CalendarClock, Home, FileText, Banknote, ArrowLeft, Check } from 'lucide-react';
import PageShell from '../../components/PageShell';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const CreateBooking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { success, error } = useToast();

  const [categories, setCategories] = useState([]);
  const [wards, setWards] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    categoryId: searchParams.get('categoryId') || '',
    wardId: searchParams.get('wardId') || '',
    scheduledTime: '',
    address: '',
    description: '',
    price: ''
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [catRes, wardRes] = await Promise.all([api.get('/categories'), api.get('/wards')]);
        setCategories(catRes.data);
        setWards(wardRes.data);
      } catch (err) {
        error('Failed to load form options');
      } finally {
        setLoadingMeta(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        ...form,
        price: parseFloat(form.price),
        scheduledTime: new Date(form.scheduledTime).toISOString()
      });
      success('Booking request submitted!');
      navigate('/customer/bookings');
    } catch (err) {
      const detail = err.response?.data?.details?.[0]?.message;
      error(detail || err.response?.data?.error || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const Field = ({ label, icon: Icon, children }) => (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Icon className="h-5 w-5 text-gray-500" />
        </div>
        {children}
      </div>
    </div>
  );

  return (
    <PageShell>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mb-1">Create a Booking</h1>
      <p className="text-gray-400 mb-8">Tell us what you need and when</p>

      <div className="max-w-2xl">
        {loadingMeta ? (
          <div className="glass-card rounded-2xl h-96 animate-pulse" />
        ) : (
          <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <Field label="Service Category" icon={Tag}>
                <select
                  required
                  value={form.categoryId}
                  onChange={update('categoryId')}
                  className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm appearance-none"
                >
                  <option value="">Select a service…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#0b0f19]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Ward" icon={MapPin}>
                <select
                  required
                  value={form.wardId}
                  onChange={update('wardId')}
                  className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm appearance-none"
                >
                  <option value="">Select a ward…</option>
                  {wards.map((w) => (
                    <option key={w.id} value={w.id} className="bg-[#0b0f19]">
                      Ward {w.wardNumber} — {w.wardName}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Scheduled Date & Time" icon={CalendarClock}>
              <input
                required
                type="datetime-local"
                value={form.scheduledTime}
                onChange={update('scheduledTime')}
                className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm"
              />
            </Field>

            <Field label="Address" icon={Home}>
              <input
                required
                minLength={5}
                type="text"
                value={form.address}
                onChange={update('address')}
                placeholder="House no., street, landmark"
                className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm placeholder-gray-500"
              />
            </Field>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
              <div className="relative">
                <div className="absolute top-3 left-0 pl-3.5 flex items-start pointer-events-none">
                  <FileText className="h-5 w-5 text-gray-500" />
                </div>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={form.description}
                  onChange={update('description')}
                  placeholder="Describe the problem or service you need (min 10 characters)…"
                  className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm placeholder-gray-500 resize-none"
                />
              </div>
            </div>

            <Field label="Offered Price (Rs.)" icon={Banknote}>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={form.price}
                onChange={update('price')}
                placeholder="1500"
                className="glass-input w-full pl-10 pr-4 py-3 rounded-xl text-sm placeholder-gray-500"
              />
            </Field>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 disabled:opacity-50 transition-all"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Check className="w-4 h-4" /> Submit Booking Request
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </PageShell>
  );
};

export default CreateBooking;

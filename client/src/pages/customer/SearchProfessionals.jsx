import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, Star, MapPin, Tag, Banknote, X } from 'lucide-react';
import PageShell from '../../components/PageShell';
import api from '../../services/api';
import StarRating from '../../components/StarRating';
import { formatNpr } from '../../utils/bookingStatus';

const SearchProfessionals = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [wards, setWards] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    ward: '',
    rating: '',
    priceMin: '',
    priceMax: ''
  });

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [c, w] = await Promise.all([api.get('/categories'), api.get('/wards')]);
        setCategories(c.data);
        setWards(w.data);
      } catch (err) {
        console.error(err);
      }
    };
    loadMeta();
  }, []);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.append(k, v);
      });
      const res = await api.get(`/professionals?${params.toString()}`);
      setResults(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Debounced search whenever filters change
  useEffect(() => {
    const t = setTimeout(runSearch, 300);
    return () => clearTimeout(t);
  }, [runSearch]);

  const update = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const reset = () => setFilters({ search: '', category: '', ward: '', rating: '', priceMin: '', priceMax: '' });

  const FilterPanel = (
    <div className="glass-panel rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-white flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-indigo-400" /> Filters
        </h3>
        <button onClick={reset} className="text-xs text-gray-400 hover:text-gray-200">Reset</button>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> Category</label>
        <select value={filters.category} onChange={update('category')} className="glass-input w-full px-3 py-2 rounded-lg text-sm appearance-none">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id} className="bg-[#0b0f19]">{c.name}</option>)}
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Ward</label>
        <select value={filters.ward} onChange={update('ward')} className="glass-input w-full px-3 py-2 rounded-lg text-sm appearance-none">
          <option value="">All wards</option>
          {wards.map((w) => <option key={w.id} value={w.id} className="bg-[#0b0f19]">Ward {w.wardNumber} — {w.wardName}</option>)}
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5"><Star className="w-3.5 h-3.5" /> Min Rating: {filters.rating || '0'}★</label>
        <input type="range" min="0" max="5" step="1" value={filters.rating || 0} onChange={update('rating')} className="w-full accent-indigo-500" />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5"><Banknote className="w-3.5 h-3.5" /> Hourly Rate (Rs.)</label>
        <div className="flex gap-2">
          <input type="number" placeholder="Min" value={filters.priceMin} onChange={update('priceMin')} className="glass-input w-full px-3 py-2 rounded-lg text-sm placeholder-gray-500" />
          <input type="number" placeholder="Max" value={filters.priceMax} onChange={update('priceMax')} className="glass-input w-full px-3 py-2 rounded-lg text-sm placeholder-gray-500" />
        </div>
      </div>
    </div>
  );

  return (
    <PageShell>
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">Find Professionals</h1>
        <p className="text-gray-400 mt-1">Verified local pros, filtered by your ward</p>
      </div>

      {/* Search bar */}
      <div className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <input
            value={filters.search}
            onChange={update('search')}
            placeholder="Search by name or expertise…"
            className="glass-input w-full pl-11 pr-4 py-3 rounded-xl text-sm placeholder-gray-500"
          />
        </div>
        <button
          onClick={() => setShowFilters((s) => !s)}
          className="lg:hidden flex items-center gap-2 px-4 rounded-xl bg-white/5 border border-white/10 text-gray-300"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block">{FilterPanel}</aside>

        {/* Mobile filter drawer */}
        {showFilters && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex justify-end" onClick={() => setShowFilters(false)}>
            <div className="w-80 max-w-[85vw] h-full bg-[#0b0f19] p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setShowFilters(false)} className="mb-3 ml-auto flex text-gray-400"><X className="w-5 h-5" /></button>
              {FilterPanel}
            </div>
          </div>
        )}

        {/* Results */}
        <div>
          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => <div key={i} className="glass-card rounded-2xl h-48 animate-pulse" />)}
            </div>
          ) : results.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <Search className="w-10 h-10 mx-auto text-gray-600 mb-3" />
              <p className="text-gray-400">No professionals match your filters.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-3">{results.length} professional{results.length !== 1 ? 's' : ''} found</p>
              <div className="grid sm:grid-cols-2 gap-4">
                {results.map((p) => (
                  <div key={p.id} className="glass-card rounded-2xl p-5 flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display font-semibold text-white truncate">{p.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <StarRating value={Math.round(p.avgRating)} readOnly size="w-3.5 h-3.5" />
                          <span className="text-xs text-gray-500">{p.avgRating?.toFixed(1)}</span>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-indigo-300 shrink-0">{formatNpr(p.hourlyRate)}<span className="text-gray-500 font-normal">/hr</span></span>
                    </div>

                    {p.bio && <p className="text-sm text-gray-400 mt-2 line-clamp-2">{p.bio}</p>}

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {p.categories?.slice(0, 3).map((c) => (
                        <span key={c.id} className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-300">{c.name}</span>
                      ))}
                    </div>

                    <button
                      onClick={() => navigate(`/customer/bookings/new?categoryId=${p.categories?.[0]?.id || ''}&wardId=${p.wards?.[0]?.id || ''}`)}
                      className="mt-4 w-full py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all"
                    >
                      Book Now
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </PageShell>
  );
};

export default SearchProfessionals;

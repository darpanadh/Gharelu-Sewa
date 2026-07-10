import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Sparkles,
  BarChart3,
  Users,
  CheckSquare,
  Wrench,
  Layers,
  MapPin,
  TrendingUp,
  Ban,
  CheckCircle2,
  Trash2,
  Plus,
  Edit2,
  AlertCircle,
  LogOut,
  FileText,
  CalendarClock,
  UserCircle2
} from 'lucide-react';

const AdminMetrics = () => {
  const { logout, user: currentUser } = useAuth();

  // Navigation
  const [activeTab, setActiveTab] = useState('metrics'); // metrics, verify, bookings, categories, wards, users

  // Data states
  const [metrics, setMetrics] = useState(null);
  const [pendingPros, setPendingPros] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wards, setWards] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [professionals, setProfessionals] = useState([]);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Category Form Modal States
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('Wrench');

  // Ward Form Modal States
  const [showWardModal, setShowWardModal] = useState(false);
  const [editingWard, setEditingWard] = useState(null);
  const [wardMunicipality, setWardMunicipality] = useState('Kathmandu');
  const [wardNumber, setWardNumber] = useState('');
  const [wardName, setWardName] = useState('');

  // Fetch all dashboard data
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [metricsRes, pendingRes, catsRes, wardsRes, usersRes, bookingsRes, prosRes] = await Promise.all([
        api.get('/admin/metrics'),
        api.get('/admin/professionals/pending'),
        api.get('/categories'),
        api.get('/wards'),
        api.get('/admin/users'),
        api.get('/bookings'),
        api.get('/professionals')
      ]);
      setMetrics(metricsRes.data);
      setPendingPros(pendingRes.data);
      setCategories(catsRes.data);
      setWards(wardsRes.data);
      setUsers(usersRes.data);
      setBookings(bookingsRes.data.bookings || []);
      setProfessionals(prosRes.data);
    } catch (err) {
      setError('Failed to fetch admin dashboard records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle professional verification approval / rejection
  const handleVerification = async (profId, status) => {
    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.patch(`/admin/professionals/${profId}/verify`, { status });
      setSuccess(`Professional profile has been ${status === 'APPROVED' ? 'approved' : 'declined'}.`);
      fetchData(); // Refresh records
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update professional verification status.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle user suspension toggle
  const handleToggleSuspend = async (userId, currentStatus) => {
    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      const newStatus = !currentStatus;
      await api.patch(`/admin/users/${userId}/suspend`, { isActive: newStatus });
      setSuccess(`User has been ${newStatus ? 'reactivated' : 'suspended'}.`);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update user suspension status.');
    } finally {
      setActionLoading(false);
    }
  };

  // Category Submit
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      if (editingCategory) {
        // Edit Category
        await api.patch(`/categories/${editingCategory.id}`, {
          name: catName,
          description: catDesc,
          iconUrl: catIcon
        });
        setSuccess('Category updated successfully.');
      } else {
        // Create Category
        await api.post('/categories', {
          name: catName,
          description: catDesc,
          iconUrl: catIcon
        });
        setSuccess('Category created successfully.');
      }
      setShowCatModal(false);
      setEditingCategory(null);
      setCatName('');
      setCatDesc('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save category.');
    } finally {
      setActionLoading(false);
    }
  };

  // Ward Submit
  const handleWardSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      const num = parseInt(wardNumber, 10);
      if (editingWard) {
        // Edit Ward
        await api.patch(`/wards/${editingWard.id}`, {
          municipality: wardMunicipality,
          wardNumber: num,
          wardName
        });
        setSuccess('Ward updated successfully.');
      } else {
        // Create Ward
        await api.post('/wards', {
          municipality: wardMunicipality,
          wardNumber: num,
          wardName
        });
        setSuccess('Ward created successfully.');
      }
      setShowWardModal(false);
      setEditingWard(null);
      setWardNumber('');
      setWardName('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save ward.');
    } finally {
      setActionLoading(false);
    }
  };

  // Helpers to prepare edit modals
  const openEditCategory = (cat) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setCatIcon(cat.iconUrl || 'Wrench');
    setShowCatModal(true);
  };

  const openEditWard = (w) => {
    setEditingWard(w);
    setWardMunicipality(w.municipality);
    setWardNumber(w.wardNumber.toString());
    setWardName(w.wardName);
    setShowWardModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-400 text-sm font-medium">Loading Administrator Console...</p>
        </div>
      </div>
    );
  }

  const BASE_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#0d1321] border-r border-white/5 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="p-6 flex items-center gap-2.5 border-b border-white/5">
            <div className="bg-indigo-600 p-2 rounded-xl text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-white to-indigo-300 bg-clip-text text-transparent">
              Gharelu Sewa Admin
            </span>
          </div>

          {/* User profile */}
          <div className="px-6 py-4 border-b border-white/5">
            <div className="text-sm font-semibold text-white truncate">{currentUser?.name}</div>
            <div className="text-xs text-indigo-400 font-medium mt-0.5">Platform Director</div>
          </div>

          {/* Tabs */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveTab('metrics')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'metrics'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Metrics Overview
            </button>

            <button
              onClick={() => setActiveTab('verify')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all relative ${
                activeTab === 'verify'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              Pending Verifications
              {pendingPros.length > 0 && (
                <span className="absolute right-4 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {pendingPros.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('bookings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'bookings'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <CalendarClock className="w-4 h-4" />
              Manage Bookings
            </button>

            <button
              onClick={() => setActiveTab('categories')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'categories'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              Manage Categories
            </button>

            <button
              onClick={() => setActiveTab('wards')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'wards'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <MapPin className="w-4 h-4" />
              Manage Wards
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'users'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              Manage Users
            </button>
          </nav>
        </div>

        {/* Logout */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout Session
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow p-8 overflow-y-auto max-w-7xl">
        {/* Messages */}
        {error && (
          <div className="mb-6 bg-red-900/20 border border-red-500/20 text-red-200 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-6 bg-emerald-950/20 border border-emerald-500/20 text-emerald-200 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        {/* TAB 1: METRICS OVERVIEW */}
        {activeTab === 'metrics' && metrics && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-display font-bold text-white">Platform Metrics</h2>
              <p className="text-gray-400 text-sm mt-0.5">Real-time health monitoring and transaction values.</p>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl flex items-center gap-4">
                <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-medium">Total Bookings</div>
                  <div className="text-2xl font-bold mt-1 text-white">{metrics.totalBookings}</div>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl flex items-center gap-4">
                <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-medium">Gross Revenue</div>
                  <div className="text-2xl font-bold mt-1 text-white">Rs. {metrics.totalRevenue}</div>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl flex items-center gap-4">
                <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400">
                  <Wrench className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-medium">Verified Pros</div>
                  <div className="text-2xl font-bold mt-1 text-white">{metrics.activeProfessionals}</div>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl flex items-center gap-4">
                <div className="p-3 bg-rose-500/10 rounded-xl text-rose-400">
                  <Ban className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-medium">Cancellations</div>
                  <div className="text-2xl font-bold mt-1 text-white">{metrics.cancelledBookings}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PENDING VERIFICATIONS */}
        {activeTab === 'verify' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-white">Pending Verifications</h2>
              <p className="text-gray-400 text-sm mt-0.5">Review documentation uploaded by newly registered professionals.</p>
            </div>

            {pendingPros.length === 0 ? (
              <div className="glass-panel rounded-2xl p-12 text-center border border-white/5">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                <h3 className="font-semibold text-lg">All caught up!</h3>
                <p className="text-xs text-gray-500 mt-1">There are no pending professional verification requests.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingPros.map((prof) => (
                  <div key={prof.id} className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
                      <div>
                        <h3 className="font-display font-bold text-lg text-white">{prof.name}</h3>
                        <p className="text-xs text-gray-400">{prof.email} &bull; {prof.phone}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleVerification(prof.id, 'APPROVED')}
                          disabled={actionLoading}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
                        >
                          Approve Profile
                        </button>
                        <button
                          onClick={() => handleVerification(prof.id, 'REJECTED')}
                          disabled={actionLoading}
                          className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
                        >
                          Decline Request
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="md:col-span-2 space-y-2">
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Bio & Rates</div>
                        <p className="text-xs text-gray-300 leading-relaxed bg-white/5 p-3 rounded-lg border border-white/5">{prof.bio || 'No bio provided.'}</p>
                        <div className="text-xs text-gray-400 mt-2">
                          Rate: <span className="text-white font-semibold">Rs. {prof.hourlyRate} / hour</span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Categories & Wards</div>
                        <div className="flex flex-wrap gap-1.5">
                          {prof.categories.map((c) => (
                            <span key={c.id} className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                              {c.name}
                            </span>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {prof.wards.map((w) => (
                            <span key={w.id} className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                              Ward {w.wardNumber} - {w.wardName}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Uploaded Verification Documents</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {prof.documents.map((doc) => (
                          <a
                            key={doc.id}
                            href={`${BASE_URL}${doc.fileUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2.5 p-3 bg-white/5 border border-white/5 hover:border-indigo-500/30 rounded-xl transition-all"
                          >
                            <FileText className="w-5 h-5 text-indigo-400" />
                            <div className="truncate">
                              <div className="text-xs font-semibold text-white truncate">{doc.docType}</div>
                              <div className="text-[10px] text-gray-500 truncate">Click to view/download</div>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MANAGE CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-display font-bold text-white">Service Categories</h2>
                <p className="text-gray-400 text-sm mt-0.5">Manage master definitions of household utilities.</p>
              </div>
              <button
                onClick={() => {
                  setEditingCategory(null);
                  setCatName('');
                  setCatDesc('');
                  setShowCatModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                Add Category
              </button>
            </div>

            {/* Category Form Modal Overlay */}
            {showCatModal && (
              <div className="fixed inset-0 z-50 bg-[#070a12]/80 backdrop-filter backdrop-blur-sm flex items-center justify-center p-4">
                <div className="glass-panel max-w-md w-full p-6 sm:p-8 rounded-2xl border border-white/10 shadow-2xl relative">
                  <h3 className="text-lg font-bold text-white mb-4">
                    {editingCategory ? 'Edit Category' : 'Create Service Category'}
                  </h3>
                  <form onSubmit={handleCategorySubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase">Category Name</label>
                      <input
                        type="text"
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        className="glass-input block w-full mt-1 px-4 py-2.5 rounded-xl text-sm placeholder-gray-500"
                        placeholder="e.g. Electrician"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase">Description</label>
                      <textarea
                        rows={3}
                        required
                        value={catDesc}
                        onChange={(e) => setCatDesc(e.target.value)}
                        className="glass-input block w-full mt-1 p-3 rounded-xl text-sm placeholder-gray-500"
                        placeholder="Define work details..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase">Icon Identifier</label>
                      <input
                        type="text"
                        value={catIcon}
                        onChange={(e) => setCatIcon(e.target.value)}
                        className="glass-input block w-full mt-1 px-4 py-2.5 rounded-xl text-sm placeholder-gray-500"
                        placeholder="Wrench, Zap, Droplet etc."
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowCatModal(false)}
                        className="px-4 py-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10"
                      >
                        Save Category
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => (
                <div key={cat.id} className="glass-panel p-5 rounded-2xl border border-white/5 shadow-xl flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-display font-semibold text-white text-base">{cat.name}</div>
                      <span className="text-[10px] bg-indigo-500/10 text-indigo-300 font-semibold px-2 py-0.5 rounded-full">{cat.iconUrl}</span>
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed line-clamp-3">{cat.description || 'No description'}</p>
                  </div>
                  <div className="flex justify-end gap-1.5 pt-4 mt-4 border-t border-white/5">
                    <button
                      onClick={() => openEditCategory(cat)}
                      className="p-2 text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: MANAGE WARDS */}
        {activeTab === 'wards' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-display font-bold text-white">Municipality Wards</h2>
                <p className="text-gray-400 text-sm mt-0.5">Manage ward mapping regions for matching.</p>
              </div>
              <button
                onClick={() => {
                  setEditingWard(null);
                  setWardNumber('');
                  setWardName('');
                  setShowWardModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                Add Ward
              </button>
            </div>

            {/* Ward Form Modal Overlay */}
            {showWardModal && (
              <div className="fixed inset-0 z-50 bg-[#070a12]/80 backdrop-filter backdrop-blur-sm flex items-center justify-center p-4">
                <div className="glass-panel max-w-md w-full p-6 sm:p-8 rounded-2xl border border-white/10 shadow-2xl relative">
                  <h3 className="text-lg font-bold text-white mb-4">
                    {editingWard ? 'Edit Ward' : 'Create Ward Definition'}
                  </h3>
                  <form onSubmit={handleWardSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase">Municipality</label>
                      <input
                        type="text"
                        required
                        value={wardMunicipality}
                        onChange={(e) => setWardMunicipality(e.target.value)}
                        className="glass-input block w-full mt-1 px-4 py-2.5 rounded-xl text-sm placeholder-gray-500"
                        placeholder="Kathmandu"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase">Ward Number</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={wardNumber}
                        onChange={(e) => setWardNumber(e.target.value)}
                        className="glass-input block w-full mt-1 px-4 py-2.5 rounded-xl text-sm placeholder-gray-500"
                        placeholder="e.g. 5"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase">Ward Name (Area)</label>
                      <input
                        type="text"
                        required
                        value={wardName}
                        onChange={(e) => setWardName(e.target.value)}
                        className="glass-input block w-full mt-1 px-4 py-2.5 rounded-xl text-sm placeholder-gray-500"
                        placeholder="e.g. Baluwatar"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowWardModal(false)}
                        className="px-4 py-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10"
                      >
                        Save Ward
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="glass-panel rounded-2xl border border-white/5 shadow-xl overflow-hidden">
              <table className="min-w-full divide-y divide-white/5">
                <thead className="bg-[#121824]/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Municipality</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ward Number</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ward Location Name</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm text-gray-300">
                  {wards.map((w) => (
                    <tr key={w.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-white">{w.municipality}</td>
                      <td className="px-6 py-4 whitespace-nowrap">Ward {w.wardNumber}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{w.wardName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-xs font-medium">
                        <button
                          onClick={() => openEditWard(w)}
                          className="text-indigo-400 hover:text-indigo-300 px-3 py-1 hover:bg-indigo-500/10 rounded-lg transition-all"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: MANAGE BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-white">Booking Management</h2>
              <p className="text-gray-400 text-sm mt-0.5">View all bookings and assign professionals to open requests.</p>
            </div>

            <div className="glass-panel rounded-2xl border border-white/5 shadow-xl overflow-hidden animate-fadeIn">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-white/5">
                  <thead className="bg-[#121824]/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Service</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ward</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Scheduled</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Professional</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Price</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-sm text-gray-300">
                    {bookings.map((b) => {
                      const statusColors = {
                        REQUESTED: 'bg-amber-500/15 text-amber-300',
                        PROFESSIONAL_ASSIGNED: 'bg-blue-500/15 text-blue-300',
                        ACCEPTED: 'bg-cyan-500/15 text-cyan-300',
                        IN_PROGRESS: 'bg-indigo-500/15 text-indigo-300',
                        COMPLETED: 'bg-emerald-500/15 text-emerald-300',
                        PAID: 'bg-green-500/15 text-green-300',
                        CANCELLED: 'bg-red-500/15 text-red-300',
                        CLOSED: 'bg-gray-500/15 text-gray-300'
                      };
                      const canAssign = b.status === 'REQUESTED' || b.status === 'RE_MATCHING';
                      const eligiblePros = professionals.filter((p) =>
                        p.categories?.some((c) => c.id === b.category?.id) &&
                        p.wards?.some((w) => w.id === b.ward?.id)
                      );

                      return (
                        <tr key={b.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <UserCircle2 className="w-4 h-4 text-gray-500" />
                              <span className="font-medium text-white">{b.customer?.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{b.category?.name}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs">Ward {b.ward?.wardNumber}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs">
                            {new Date(b.scheduledTime).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs">
                            {b.professional?.user?.name || <span className="text-gray-600">—</span>}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusColors[b.status] || 'bg-gray-500/15 text-gray-300'}`}>
                              {b.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs font-medium">Rs. {b.price}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            {canAssign && eligiblePros.length > 0 ? (
                              <select
                                onChange={(e) => {
                                  if (e.target.value) {
                                    api.patch(`/bookings/${b.id}/assign`, { professionalId: e.target.value })
                                      .then(() => {
                                        setSuccess('Professional assigned.');
                                        fetchData();
                                      })
                                      .catch((err) => setError(err.response?.data?.error || 'Assignment failed.'));
                                  }
                                }}
                                className="text-xs px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10"
                              >
                                <option value="">Assign Pro</option>
                                {eligiblePros.map((p) => (
                                  <option key={p.id} value={p.id} className="bg-[#0b0f19]">
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-[10px] text-gray-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: MANAGE USERS */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-white">User Accounts</h2>
              <p className="text-gray-400 text-sm mt-0.5">View user registrations and suspend/reactivate profiles.</p>
            </div>

            <div className="glass-panel rounded-2xl border border-white/5 shadow-xl overflow-hidden animate-fadeIn">
              <table className="min-w-full divide-y divide-white/5">
                <thead className="bg-[#121824]/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Email / Phone</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm text-gray-300">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-white">{u.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>{u.email}</div>
                        <div className="text-[10px] text-gray-500 mt-0.5">{u.phone}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                              : u.role === 'PROFESSIONAL'
                              ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                              : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            u.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-xs font-medium">
                        {u.role !== 'ADMIN' ? (
                          <button
                            onClick={() => handleToggleSuspend(u.id, u.isActive)}
                            disabled={actionLoading}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                              u.isActive
                                ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                                : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                            }`}
                          >
                            {u.isActive ? 'Suspend' : 'Reactivate'}
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-600 font-normal">No Actions</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminMetrics;

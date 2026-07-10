import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles, LogOut, Menu, X, LayoutDashboard, Search, CalendarClock, Briefcase, ShieldCheck } from 'lucide-react';
import NotificationBell from './NotificationBell';

const ROLE_BADGE = {
  CUSTOMER: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  PROFESSIONAL: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  ADMIN: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
};

const NAV_LINKS = {
  CUSTOMER: [
    { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customer/search', label: 'Find Pros', icon: Search },
    { to: '/customer/bookings', label: 'My Bookings', icon: CalendarClock }
  ],
  PROFESSIONAL: [
    { to: '/professional/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/professional/jobs', label: 'My Jobs', icon: Briefcase }
  ],
  ADMIN: [{ to: '/admin/metrics', label: 'Control Center', icon: ShieldCheck }]
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = (user && NAV_LINKS[user.role]) || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (to) => location.pathname === to;

  return (
    <nav className="sticky top-0 z-40 glass-panel border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={links[0]?.to || '/'} className="flex items-center gap-2 shrink-0">
            <div className="bg-indigo-600 p-1.5 rounded-lg text-white shadow-lg shadow-indigo-600/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent hidden sm:block">
              घरेलु सेवा
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-1">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                    isActive(l.to)
                      ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30'
                      : 'text-gray-400 hover:text-gray-100 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {l.label}
                </Link>
              );
            })}
          </div>

          {/* Right cluster */}
          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />

            <div className="hidden sm:flex items-center gap-2 pl-1">
              <div className="text-right leading-tight">
                <p className="text-sm font-medium text-gray-100 max-w-[120px] truncate">{user?.name}</p>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${ROLE_BADGE[user?.role] || ''}`}>
                  {user?.role}
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl text-sm bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-gray-300"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 px-4 py-3 space-y-1">
          {links.map((l) => {
            const Icon = l.icon;
            return (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive(l.to) ? 'bg-indigo-600/20 text-indigo-200' : 'text-gray-300 hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {l.label}
              </Link>
            );
          })}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-300 hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

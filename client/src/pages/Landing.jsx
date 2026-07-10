import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Shield, MapPin, Zap, Clock, ArrowRight, CheckCircle, Star } from 'lucide-react';

const Landing = () => {
  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-[20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-emerald-500/10 blur-[130px] pointer-events-none"></div>

      {/* Header */}
      <header className="z-10 w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-600/30">
            <Sparkles className="w-6 h-6" />
          </div>
          <span className="font-display font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
            घरेलु सेवा
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="text-sm font-medium text-gray-300 hover:text-white transition-colors py-2 px-4"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 py-2.5 px-5 rounded-xl transition-all shadow-md shadow-indigo-600/20"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-grow z-10 w-full max-w-7xl mx-auto px-6 py-12 md:py-24 flex flex-col lg:flex-row items-center gap-12">
        <div className="lg:w-1/2 flex flex-col space-y-6 text-center lg:text-left">
          <div className="inline-flex self-center lg:self-start items-center gap-1.5 px-3 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-xs font-semibold text-indigo-300">
            <MapPin className="w-3.5 h-3.5" />
            Kathmandu Metropolitan Wards Coverage
          </div>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold text-white leading-tight tracking-tight">
            Reliable Local Services,{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-indigo-200 bg-clip-text text-transparent">
              At Your Fingertips
            </span>
          </h1>
          <p className="text-base sm:text-lg text-gray-400 max-w-xl mx-auto lg:mx-0">
            Connect instantly with verified local utility professionals for plumbing, electrical,
            carpentry, and appliance repair. Automated booking and real-time coordination tailored to
            your local municipal ward boundaries.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 py-3.5 px-8 rounded-xl transition-all shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/35 hover:-translate-y-0.5"
            >
              Book a Service Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 py-3.5 px-8 rounded-xl transition-all"
            >
              Join as a Professional
            </Link>
          </div>

          {/* Social Proof */}
          <div className="flex items-center justify-center lg:justify-start gap-6 pt-8 border-t border-white/5">
            <div className="flex -space-x-2">
              <span className="w-8 h-8 rounded-full border-2 border-[#0b0f19] bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white">S</span>
              <span className="w-8 h-8 rounded-full border-2 border-[#0b0f19] bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-[10px] font-bold text-white">M</span>
              <span className="w-8 h-8 rounded-full border-2 border-[#0b0f19] bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-[10px] font-bold text-white">R</span>
            </div>
            <div>
              <div className="flex items-center text-amber-400 gap-0.5">
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <span className="text-white text-xs font-semibold ml-2">4.9 / 5</span>
              </div>
              <p className="text-[11px] text-gray-500">Trusted by 1,000+ residents in Kathmandu</p>
            </div>
          </div>
        </div>

        {/* Feature Cards Grid (Hero Visual) */}
        <div className="lg:w-1/2 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl flex flex-col space-y-3">
            <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400 w-fit">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white">Verified Tradespeople</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Every professional submits verification documents (Citizenship, License, Certifications) checked manually by our admin team before accepting jobs.
            </p>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl flex flex-col space-y-3">
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 w-fit">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white">Ward-Based Matching</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Get matched instantly with professionals operating in your specific municipal ward, reducing transit time and providing faster emergency responses.
            </p>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl flex flex-col space-y-3">
            <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400 w-fit">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white">Live State Timeline</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Monitor your booking from assignment to completion. A server-validated booking state machine prevents illegal status updates.
            </p>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl flex flex-col space-y-3">
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400 w-fit">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white">Real-Time Sync</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Instant alerts and status synchronization powered by Socket.IO. Frontends update instantly when status transitions happen.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="z-10 w-full max-w-7xl mx-auto px-6 py-6 border-t border-white/5 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} Gharelu Sewa. All rights reserved. Made for urban convenience.
      </footer>
    </div>
  );
};

export default Landing;

import React from 'react';
import Navbar from './Navbar';

/**
 * Standard authenticated-page wrapper: dark background, ambient blobs, sticky Navbar,
 * and a centered content container.
 */
const PageShell = ({ children }) => (
  <div className="min-h-screen bg-[#0b0f19] text-gray-100 relative">
    {/* Ambient glow */}
    <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none" />
    <div className="fixed bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-[130px] pointer-events-none" />

    <Navbar />
    <main className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>
  </div>
);

export default PageShell;

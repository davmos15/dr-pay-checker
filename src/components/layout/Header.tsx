'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="bg-[#1e3a5f] text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Dr PayChecker
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="/" className="hover:text-teal-300 transition-colors">
            Home
          </Link>
          <Link href="/check" className="hover:text-teal-300 transition-colors">
            Check My Pay
          </Link>
          <Link href="/faq" className="hover:text-teal-300 transition-colors">
            FAQ
          </Link>
          <Link href="/disclaimer" className="hover:text-teal-300 transition-colors">
            Disclaimer
          </Link>
          <Link
            href="/check"
            className="ml-2 bg-teal-500 hover:bg-teal-400 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
          >
            Check My Pay
          </Link>
        </nav>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {menuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile nav */}
      {menuOpen && (
        <nav className="md:hidden bg-[#162d4a] border-t border-[#2a5080] px-4 pb-4">
          <Link href="/" className="block py-2 hover:text-teal-300" onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/check" className="block py-2 hover:text-teal-300" onClick={() => setMenuOpen(false)}>
            Check My Pay
          </Link>
          <Link href="/faq" className="block py-2 hover:text-teal-300" onClick={() => setMenuOpen(false)}>
            FAQ
          </Link>
          <Link href="/disclaimer" className="block py-2 hover:text-teal-300" onClick={() => setMenuOpen(false)}>
            Disclaimer
          </Link>
        </nav>
      )}
    </header>
  );
}

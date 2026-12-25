'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/create', label: 'Create Proof' },
  { href: '/verify', label: 'Verify' },
  { href: '/proofs', label: 'History' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-rule">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <Link
          href="/"
          className="font-serif text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 hover:text-cobalt transition-colors"
        >
          Primus Audit Proof
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                  isActive
                    ? 'text-ink border-cobalt'
                    : 'border-transparent hover:text-ink hover:border-rule-strong'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <Link
            href="/create"
            className="px-4 py-2 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors whitespace-nowrap shrink-0 rounded-sm"
          >
            Create Audit Proof
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden p-2 text-ink hover:text-cobalt transition-colors shrink-0"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-rule bg-surface px-6 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block py-2.5 text-sm font-medium border-b border-rule/60 last:border-b-0 ${
                  isActive ? 'text-cobalt' : 'text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-3">
            <Link
              href="/create"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center px-4 py-2.5 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors rounded-sm"
            >
              Create Audit Proof
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

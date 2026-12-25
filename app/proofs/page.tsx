import Link from 'next/link';
import { ProofsHistoryTable } from '@/components/ProofsHistoryTable';

export default function ProofsHistoryPage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-8">
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-medium text-ink-muted">Local Browser Ledger</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Audit Proof History
          </h1>
          <p className="text-base text-ink-secondary leading-relaxed">
            Inspect, filter, verify, or export previously generated audit proof certificates
            stored locally in this browser.
          </p>
        </div>

        <Link
          href="/create"
          className="px-5 py-2.5 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors rounded-sm whitespace-nowrap shrink-0"
        >
          New Audit Proof
        </Link>
      </header>

      <ProofsHistoryTable />
    </div>
  );
}

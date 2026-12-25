import { Suspense } from 'react';
import { VerifyWorkspace } from '@/components/VerifyWorkspace';

export default function VerifyPage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      <header className="space-y-2.5 max-w-2xl border-b border-rule pb-8">
        <p className="text-xs font-medium text-ink-muted">Independent Audit Check</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Verify Proof Certificate
        </h1>
        <p className="text-base text-ink-secondary leading-relaxed">
          Paste a Primus Audit Proof JSON envelope or canonical 0x proof hash to independently
          confirm schema integrity, allowlisted provider origin, signature validity, and
          selective-disclosure field commitments.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="bg-surface border border-rule p-12 text-sm text-ink-muted">
            Loading verification workspace...
          </div>
        }
      >
        <VerifyWorkspace />
      </Suspense>
    </div>
  );
}

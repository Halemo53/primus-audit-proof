import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-paper mt-24">
      <div className="max-w-[1200px] mx-auto px-6 py-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-2 max-w-md">
          <p className="font-serif text-lg font-semibold text-ink">Primus Audit Proof</p>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Selective disclosure for smart contract security verdicts. Powered by Primus zkTLS
            attestations with zero report or credential leakage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-ink-secondary">
          <Link href="/" className="hover:text-ink transition-colors whitespace-nowrap">
            Overview
          </Link>
          <Link href="/create" className="hover:text-ink transition-colors whitespace-nowrap">
            Create Proof
          </Link>
          <Link href="/verify" className="hover:text-ink transition-colors whitespace-nowrap">
            Verify Proof
          </Link>
          <Link href="/proofs" className="hover:text-ink transition-colors whitespace-nowrap">
            Proof History
          </Link>
        </div>
      </div>
      <div className="border-t border-rule/70">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-ink-muted">
          <span>Audit proofs record only cryptographic hashes and claimed predicate verdicts.</span>
          <span className="font-mono">AuditProofRegistry.sol · Base Sepolia · BNB Testnet</span>
        </div>
      </div>
    </footer>
  );
}

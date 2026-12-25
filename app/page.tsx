import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ALLOWLISTED_PROVIDERS } from '@/lib/providers';
import { SampleDisclosurePreview } from '@/components/SampleDisclosurePreview';

const REGISTRY_EXCERPT = `contract AuditProofRegistry {
    struct ProofRecord {
        bytes32 proofHash;
        address contractAddress;
        string commitHash;
        string providerId;
        address recipient;
        address recordedBy;
        uint64 attestedAt;
        bool passed;
    }

    function recordProof(
        bytes32 proofHash,
        address contractAddress,
        string calldata commitHash,
        string calldata providerId,
        address recipient,
        bool passed
    ) external { ... }
}`;

export default function HomePage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6">
      {/* Asymmetric Split Editorial Hero */}
      <section className="py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-stretch border-b border-rule">
        <div className="lg:col-span-7 flex flex-col justify-between gap-10">
          <div className="space-y-6">
            <p className="text-xs font-medium text-ink-muted tracking-wide">
              Primus zkTLS · Selective Audit Disclosure
            </p>
            <h1 className="font-serif text-[clamp(2.4rem,4.4vw,3.9rem)] leading-[1.08] tracking-tight font-semibold text-ink [text-wrap:balance]">
              Prove your smart contract passed audit without publishing the report.
            </h1>
            <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-2xl">
              Sharing an entire audit PDF exposes internal architecture, minor findings, and
              unpatched exploit notes. Saying &ldquo;we are audited&rdquo; without cryptographic
              evidence asks partners to take your word for it. Primus zkTLS attests only the
              verdict claims you choose—leaving confidential details and API tokens private.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors rounded-sm whitespace-nowrap"
              >
                Create Audit Proof
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center px-5 py-3 text-sm font-medium text-ink border border-rule-strong bg-surface hover:bg-recessed/60 transition-colors rounded-sm whitespace-nowrap"
              >
                Verify an Existing Proof
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
              <span>Zero PDF publication</span>
              <span aria-hidden="true">·</span>
              <span>Server-side token isolation</span>
              <span aria-hidden="true">·</span>
              <span>Optional Base Sepolia &amp; BNB Testnet anchor</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <SampleDisclosurePreview />
        </div>
      </section>

      {/* Full-Width Quantitative Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border-b border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
        <div className="py-8 sm:pr-8 space-y-1.5">
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {ALLOWLISTED_PROVIDERS.length} allowlisted
          </p>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Restricted audit provider hosts checked on every server request to block arbitrary
            outbound calls.
          </p>
        </div>
        <div className="py-8 sm:px-8 space-y-1.5">
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">0 secrets leaked</p>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Masked provider API tokens stay inside the route handler and never appear in logs,
            storage, or proof JSON.
          </p>
        </div>
        <div className="py-8 sm:pl-8 space-y-1.5">
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">SHA-256 bound</p>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Every claim predicate is hashed into a single canonical commitment suitable for
            on-chain recording.
          </p>
        </div>
      </section>

      {/* Numbered Methodology Sections */}
      <section className="py-20 border-b border-rule space-y-12">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            How selective audit attestation works
          </h2>
          <p className="text-base text-ink-secondary leading-relaxed">
            A three-step verification protocol designed for protocol teams, security researchers,
            and institutional due-diligence desks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
          <div className="space-y-3 pt-5 border-t border-rule-strong">
            <h3 className="font-serif text-xl font-semibold text-ink">
              01. Bind the revision
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Specify the deployed contract address, network, and exact audited commit hash.
              Choose an allowlisted audit provider and enter the masked server-side API token
              when querying live endpoints.
            </p>
          </div>

          <div className="space-y-3 pt-5 border-t border-rule-strong">
            <h3 className="font-serif text-xl font-semibold text-ink">
              02. Extract only verdicts
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              The server evaluates strict JSONPath predicates—such as{' '}
              <span className="font-mono text-xs text-ink">$.audit.status === &quot;passed&quot;</span>{' '}
              and{' '}
              <span className="font-mono text-xs text-ink">$.audit.criticalFindings === 0</span>
              —while discarding internal architecture notes and minor findings before signing.
            </p>
          </div>

          <div className="space-y-3 pt-5 border-t border-rule-strong">
            <h3 className="font-serif text-xl font-semibold text-ink">
              03. Share or anchor on-chain
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Distribute a shareable verification link or downloadable proof JSON. Investors and
              integrators independently verify integrity on{' '}
              <Link href="/verify" className="text-cobalt underline underline-offset-4">
                /verify
              </Link>{' '}
              or cross-check the hash recorded in AuditProofRegistry.sol.
            </p>
          </div>
        </div>
      </section>

      {/* Allowlisted Provider Registry Table */}
      <section className="py-20 border-b border-rule space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              Allowlisted audit providers
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Only these verified API origins are accepted by the attestation backend. Sandbox
              providers return deterministic payloads with realistic redacted internal findings.
            </p>
          </div>
          <Link
            href="/create"
            className="text-sm font-medium text-cobalt hover:text-cobalt-hover underline underline-offset-4 whitespace-nowrap"
          >
            Select a provider &amp; attest
          </Link>
        </div>

        <div className="bg-surface border border-rule overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-rule bg-recessed/40 text-xs text-ink-muted">
                <th className="py-3 px-5 font-medium">Provider</th>
                <th className="py-3 px-5 font-medium">Allowlisted Host</th>
                <th className="py-3 px-5 font-medium">Endpoint Path</th>
                <th className="py-3 px-5 font-medium text-right">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {ALLOWLISTED_PROVIDERS.map((provider) => (
                <tr key={provider.id} className="hover:bg-recessed/20 transition-colors">
                  <td className="py-3.5 px-5 font-medium text-ink whitespace-nowrap">
                    {provider.name}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-ink-secondary whitespace-nowrap">
                    {provider.host}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-ink-muted whitespace-nowrap">
                    {provider.sampleEndpoint}
                  </td>
                  <td className="py-3.5 px-5 text-xs text-ink-secondary text-right whitespace-nowrap">
                    Deterministic sandbox
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* On-chain Registry Technical Reference */}
      <section className="py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Minimal on-chain commitment registry
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            When you want permanent public auditability, record only the 32-byte canonical proof
            hash alongside the contract address, commit hash, and pass/fail boolean inside{' '}
            <span className="font-mono text-xs text-ink">AuditProofRegistry.sol</span> on Base
            Sepolia or BNB Chain Testnet.
          </p>
          <p className="text-sm text-ink-secondary leading-relaxed">
            By default, preview mode runs with{' '}
            <span className="font-mono text-xs text-ink">MOCK_CHAIN=true</span> so teams can test
            the complete certificate and recording flow without spending testnet gas.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              href="/create"
              className="px-5 py-2.5 text-sm font-medium bg-ink text-white hover:bg-ink/90 transition-colors rounded-sm whitespace-nowrap"
            >
              Generate Your First Proof
            </Link>
            <Link
              href="/proofs"
              className="text-sm font-medium text-ink-secondary hover:text-ink underline underline-offset-4 whitespace-nowrap"
            >
              View Proof History
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface border border-rule">
          <div className="px-5 py-2.5 border-b border-rule bg-recessed/40 flex items-center justify-between text-xs text-ink-muted font-mono">
            <span>contracts/AuditProofRegistry.sol</span>
            <span>Solidity ^0.8.24</span>
          </div>
          <pre className="p-5 font-mono text-xs text-ink-secondary overflow-x-auto leading-relaxed">
            {REGISTRY_EXCERPT}
          </pre>
        </div>
      </section>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  X,
  Copy,
  Download,
  Printer,
  Share2,
  Link2,
  ShieldCheck,
  ShieldAlert,
  Lock,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import type { OnChainRecord, SignedAttestationEnvelope, SupportedChainId } from '@/lib/types';
import { encodeProofForShareUrl, truncateHash } from '@/lib/storage';
import { isMockChainEnabled, recordProofOnChain } from '@/lib/chain';

interface ProofCertificateProps {
  envelope: SignedAttestationEnvelope;
  onChain?: OnChainRecord;
  onChainRecorded?: (record: OnChainRecord) => void;
  showActions?: boolean;
}

const OPERATOR_LABELS: Record<string, string> = {
  eq: 'equals',
  neq: 'does not equal',
  lte: 'at most',
  gte: 'at least',
  exists: 'exists',
};

export function ProofCertificate({
  envelope,
  onChain,
  onChainRecorded,
  showActions = true,
}: ProofCertificateProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedChain, setSelectedChain] = useState<SupportedChainId>(
    envelope.subject.chainId === 'bsc' || envelope.subject.chainId === 'bsc-testnet'
      ? 'bsc-testnet'
      : 'base-sepolia'
  );
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const mockChain = isMockChainEnabled();

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleShareLink = () => {
    const encoded = encodeProofForShareUrl(envelope);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/verify?proof=${encoded}`;
    void copyText('share', url);
  };

  const handleDownloadJson = () => {
    const payload = JSON.stringify(envelope, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `primus-audit-proof-${envelope.attestationId}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleRecordOnChain = async () => {
    setRecording(true);
    setRecordError(null);
    try {
      const record = await recordProofOnChain(envelope, selectedChain);
      onChainRecorded?.(record);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Unable to record proof on-chain.');
    } finally {
      setRecording(false);
    }
  };

  const passedCount = envelope.claims.filter((c) => c.passed).length;

  return (
    <article className="print-certificate bg-surface border border-rule-strong">
      {/* Certificate Masthead */}
      <div className="px-6 py-5 border-b border-rule flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-recessed/40">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted font-mono">
            <span>Attestation {envelope.attestationId}</span>
            <span aria-hidden="true">·</span>
            <span>
              {envelope.attestationMode === 'primus-live'
                ? 'Primus zkTLS live'
                : 'Demo cryptographic attestation'}
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            {envelope.subject.projectName}
          </h2>
          <p className="text-sm text-ink-secondary">
            Contract: <span className="font-medium text-ink">{envelope.subject.contractName}</span>
            {envelope.subject.versionTag ? (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-mono text-xs">{envelope.subject.versionTag}</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="shrink-0 sm:text-right space-y-1">
          <div
            className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
              envelope.allPassed ? 'text-verified' : 'text-failed'
            }`}
          >
            {envelope.allPassed ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <ShieldAlert className="w-4 h-4" />
            )}
            <span>{envelope.allPassed ? 'All Claims Passed' : 'Claim Check Failed'}</span>
          </div>
          <p className="text-xs text-ink-muted font-mono tabular-nums">
            {passedCount} of {envelope.claims.length} predicates satisfied
          </p>
        </div>
      </div>

      {/* Spec Sheet Metadata Grid */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
        <div className="px-6 py-4 space-y-1">
          <dt className="text-xs text-ink-muted">Audited contract address</dt>
          <dd className="flex items-center gap-2">
            <span
              className="font-mono text-xs text-ink tabular-nums"
              title={envelope.subject.contractAddress}
            >
              {truncateHash(envelope.subject.contractAddress, 8, 6)}
            </span>
            <button
              type="button"
              onClick={() => void copyText('contract', envelope.subject.contractAddress)}
              aria-label="Copy contract address"
              className="text-ink-muted hover:text-cobalt transition-colors"
            >
              {copiedKey === 'contract' ? (
                <Check className="w-3.5 h-3.5 text-verified" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </dd>
          <dd className="text-xs text-ink-secondary">{envelope.subject.chainName}</dd>
        </div>

        <div className="px-6 py-4 space-y-1">
          <dt className="text-xs text-ink-muted">Audited commit hash</dt>
          <dd className="flex items-center gap-2">
            <span
              className="font-mono text-xs text-ink tabular-nums truncate"
              title={envelope.subject.commitHash}
            >
              {truncateHash(envelope.subject.commitHash, 10, 6)}
            </span>
            <button
              type="button"
              onClick={() => void copyText('commit', envelope.subject.commitHash)}
              aria-label="Copy commit hash"
              className="text-ink-muted hover:text-cobalt transition-colors"
            >
              {copiedKey === 'commit' ? (
                <Check className="w-3.5 h-3.5 text-verified" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </dd>
          <dd className="text-xs text-ink-secondary">
            {envelope.subject.recipientAddress
              ? `Bound: ${truncateHash(envelope.subject.recipientAddress, 6, 4)}`
              : 'Unbound public proof'}
          </dd>
        </div>

        <div className="px-6 py-4 space-y-1">
          <dt className="text-xs text-ink-muted">Audit provider source</dt>
          <dd className="text-xs font-medium text-ink">{envelope.provider.name}</dd>
          <dd className="font-mono text-xs text-ink-muted truncate">
            {envelope.provider.endpointHost}
          </dd>
        </div>

        <div className="px-6 py-4 space-y-1">
          <dt className="text-xs text-ink-muted">Issued timestamp</dt>
          <dd className="font-mono text-xs text-ink tabular-nums">
            {new Date(envelope.issuedAt).toISOString().replace('T', ' ').slice(0, 19)} UTC
          </dd>
          <dd className="text-xs text-ink-secondary tabular-nums">
            Valid until {envelope.expiresAt.slice(0, 10)}
          </dd>
        </div>
      </dl>

      {/* Predicate Verification Checklist */}
      <div className="px-6 py-6 border-b border-rule space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg font-semibold text-ink">
            Verified Claims Checklist
          </h3>
          <span className="text-xs text-ink-muted">
            Evaluated server-side via strict JSONPath extraction
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-rule text-xs text-ink-muted">
                <th className="py-2 pr-4 font-medium">Claim &amp; Path</th>
                <th className="py-2 px-4 font-medium">Predicate</th>
                <th className="py-2 px-4 font-medium">Observed</th>
                <th className="py-2 pl-4 font-medium text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {envelope.claims.map((claim) => (
                <tr key={claim.id} className="align-top">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-ink">{claim.label}</p>
                    <p className="font-mono text-xs text-ink-muted mt-0.5">{claim.parsePath}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-ink-secondary font-mono whitespace-nowrap">
                    {OPERATOR_LABELS[claim.operator] || claim.operator}{' '}
                    {claim.operator === 'exists' ? '' : claim.expectedValue}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-ink tabular-nums">
                    {claim.observedValue === null ? 'missing' : String(claim.observedValue)}
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        claim.passed ? 'text-verified' : 'text-failed'
                      }`}
                    >
                      {claim.passed ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                      {claim.passed ? 'Pass' : 'Fail'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cryptographic Proof Hash + Selective Disclosure Boundary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-rule divide-y lg:divide-y-0 lg:divide-x divide-rule">
        <div className="lg:col-span-7 px-6 py-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-medium text-ink-muted">Canonical proof hash (SHA-256)</h3>
            <button
              type="button"
              onClick={() => void copyText('proofHash', envelope.proofHash)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cobalt hover:text-cobalt-hover transition-colors whitespace-nowrap"
            >
              {copiedKey === 'proofHash' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-verified" />
                  Copied hash
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy hash
                </>
              )}
            </button>
          </div>
          <p className="font-mono text-xs bg-recessed px-3.5 py-2.5 text-ink break-all tabular-nums">
            {envelope.proofHash}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
            <div>
              <p className="text-ink-muted">Response commitment</p>
              <p className="font-mono text-ink-secondary truncate mt-0.5 tabular-nums">
                {truncateHash(envelope.responseCommitment, 12, 8)}
              </p>
            </div>
            <div>
              <p className="text-ink-muted">Request digest</p>
              <p className="font-mono text-ink-secondary truncate mt-0.5 tabular-nums">
                {truncateHash(envelope.requestDigest, 12, 8)}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 px-6 py-5 space-y-2.5 bg-recessed/25">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink">
            <Lock className="w-3.5 h-3.5 text-ink-secondary" />
            <span>{envelope.redactedFieldCount} fields withheld server-side</span>
          </div>
          <ul className="space-y-1.5 text-xs text-ink-secondary">
            {envelope.redactedCategories.map((category) => (
              <li key={category} className="flex items-center gap-2">
                <span className="text-ink-muted" aria-hidden="true">
                  —
                </span>
                <span>{category}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* On-chain Registry Section */}
      {showActions && (
        <div className="px-6 py-5 border-b border-rule space-y-3 no-print">
          {onChain ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-verified">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>
                    Recorded on {onChain.chainName}
                    {onChain.mode === 'mock' ? ' (demo registry mode)' : ''}
                  </span>
                </div>
                <p className="font-mono text-xs text-ink-secondary tabular-nums">
                  Tx: {truncateHash(onChain.txHash, 14, 10)} · Block{' '}
                  {onChain.blockNumber > 0 ? onChain.blockNumber.toLocaleString() : 'pending'}
                </p>
              </div>
              {onChain.explorerUrl && onChain.mode === 'live' && (
                <a
                  href={onChain.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cobalt hover:text-cobalt-hover whitespace-nowrap"
                >
                  View on explorer
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ) : (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-ink">
                  Anchor proof hash to AuditProofRegistry.sol
                </p>
                <p className="text-xs text-ink-muted">
                  {mockChain
                    ? 'Running in MOCK_CHAIN=true demo mode — records a deterministic simulated testnet receipt.'
                    : 'Submits a transaction via your connected EIP-1193 wallet.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={selectedChain}
                  onChange={(e) => setSelectedChain(e.target.value as SupportedChainId)}
                  aria-label="Select target testnet"
                  className="px-3 py-2 text-xs font-medium bg-paper border border-rule text-ink rounded-sm"
                >
                  <option value="base-sepolia">Base Sepolia</option>
                  <option value="bsc-testnet">BNB Chain Testnet</option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleRecordOnChain()}
                  disabled={recording}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-ink text-white hover:bg-ink/90 disabled:opacity-60 transition-colors rounded-sm whitespace-nowrap"
                >
                  {recording ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Recording...
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      Record On-Chain
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
          {recordError && <p className="text-xs text-failed">{recordError}</p>}
        </div>
      )}

      {/* Action Toolbar */}
      {showActions && (
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-recessed/30 no-print">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors rounded-sm whitespace-nowrap"
            >
              {copiedKey === 'share' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Verification Link Copied
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  Share Verification Link
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-surface border border-rule text-ink hover:border-rule-strong transition-colors rounded-sm whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download JSON
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-surface border border-rule text-ink hover:border-rule-strong transition-colors rounded-sm whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Certificate
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="text-ink-secondary hover:text-ink underline underline-offset-4 whitespace-nowrap"
            >
              {showRawJson ? 'Hide envelope JSON' : 'Inspect envelope JSON'}
            </button>
            <Link
              href={`/verify?hash=${encodeURIComponent(envelope.proofHash)}`}
              className="text-cobalt hover:text-cobalt-hover underline underline-offset-4 whitespace-nowrap"
            >
              Open in Verifier
            </Link>
          </div>
        </div>
      )}

      {showRawJson && (
        <div className="border-t border-rule bg-recessed/60 p-5 no-print">
          <pre className="font-mono text-xs text-ink-secondary overflow-x-auto leading-relaxed">
            {JSON.stringify(envelope, null, 2)}
          </pre>
        </div>
      )}
    </article>
  );
}

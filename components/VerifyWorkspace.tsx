'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  X,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  FileJson,
  AlertTriangle,
} from 'lucide-react';
import type { VerifyResult } from '@/lib/types';
import { decodeProofFromShareUrl, loadStoredProofs } from '@/lib/storage';
import { ProofCertificate } from './ProofCertificate';

export function VerifyWorkspace() {
  const searchParams = useSearchParams();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const initializedRef = useRef(false);

  const runVerification = useCallback(async (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setError('Paste a complete Proof JSON envelope or a 0x proof hash.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const isHashOnly = /^0x[a-fA-F0-9]{64}$/.test(trimmed);

      // If verifying hash-only, also inspect localStorage proof history so users can verify offline-stored proofs
      if (isHashOnly) {
        const localMatch = loadStoredProofs().find(
          (item) => item.envelope.proofHash.toLowerCase() === trimmed.toLowerCase()
        );
        if (localMatch) {
          const res = await fetch('/api/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ envelope: localMatch.envelope }),
          });
          const data = (await res.json()) as VerifyResult;
          setResult({ ...data, onChain: localMatch.onChain });
          return;
        }
      }

      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isHashOnly ? { proofHash: trimmed } : { proofJson: trimmed }
        ),
      });
      const data = (await res.json()) as VerifyResult;
      if (!res.ok) {
        throw new Error('Verification service returned an error.');
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const encodedProof = searchParams.get('proof');
    const hashParam = searchParams.get('hash');

    if (encodedProof) {
      const decoded = decodeProofFromShareUrl(encodedProof);
      if (decoded) {
        const formatted = JSON.stringify(decoded, null, 2);
        Promise.resolve().then(() => {
          setInput(formatted);
          void runVerification(formatted);
        });
        return;
      }
    }

    if (hashParam) {
      Promise.resolve().then(() => {
        setInput(hashParam);
        void runVerification(hashParam);
      });
    }
  }, [searchParams, runVerification]);

  const loadLatestLocal = () => {
    const stored = loadStoredProofs();
    if (stored.length === 0) {
      setError('No saved proofs found in local history yet. Create one first.');
      return;
    }
    const formatted = JSON.stringify(stored[0].envelope, null, 2);
    setInput(formatted);
    setError(null);
    void runVerification(formatted);
  };

  const simulateTamper = () => {
    try {
      const parsed = JSON.parse(input) as {
        claims?: Array<{ observedValue?: unknown; passed?: boolean }>;
      };
      if (!parsed.claims || parsed.claims.length === 0) {
        setError('Load a valid proof JSON before simulating tampering.');
        return;
      }
      parsed.claims[0].observedValue = 'tampered_value';
      const tampered = JSON.stringify(parsed, null, 2);
      setInput(tampered);
      void runVerification(tampered);
    } catch {
      setError('Paste a full proof JSON envelope to test tamper detection.');
    }
  };

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="proof-input" className="text-sm font-medium text-ink">
              Proof JSON envelope or 0x proof hash
            </label>
            <button
              type="button"
              onClick={loadLatestLocal}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cobalt hover:text-cobalt-hover whitespace-nowrap"
            >
              <FileJson className="w-3.5 h-3.5" />
              Load latest from history
            </button>
          </div>

          <textarea
            id="proof-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={11}
            spellCheck={false}
            placeholder='Paste full Primus Audit Proof JSON envelope or "0x..." canonical hash'
            className="w-full p-4 text-xs font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none leading-relaxed"
          />

          {error && <p className="text-xs text-failed">{error}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void runVerification(input)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover disabled:opacity-60 transition-colors rounded-sm whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify Proof'
              )}
            </button>

            {input.trim().startsWith('{') && (
              <button
                type="button"
                onClick={simulateTamper}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-surface border border-rule text-ink-secondary hover:text-failed hover:border-failed/40 transition-colors rounded-sm whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Test Tamper Detection
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setInput('');
                setResult(null);
                setError(null);
              }}
              className="px-3 py-2.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Right 5 columns: Verification Checklist */}
        <aside className="lg:col-span-5 bg-surface border border-rule p-6 space-y-5">
          <h2 className="font-serif text-lg font-semibold text-ink border-b border-rule pb-3">
            Verification Dossier
          </h2>

          {!result && (
            <p className="text-sm text-ink-secondary leading-relaxed">
              Submit a proof JSON envelope to recompute its canonical SHA-256 hash, verify
              server-side signature integrity, check selective-disclosure field commitments, and
              confirm the audit provider remains on the allowlist.
            </p>
          )}

          {result && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <div
                  className={`inline-flex items-center gap-2 text-base font-semibold ${
                    result.valid ? 'text-verified' : 'text-failed'
                  }`}
                >
                  {result.valid ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <ShieldAlert className="w-5 h-5" />
                  )}
                  <span>
                    {result.valid ? 'Proof Verified' : 'Verification Failed'}
                  </span>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">{result.summary}</p>
                <p className="text-xs font-mono text-ink-muted tabular-nums">
                  Checked {result.checkedAt.replace('T', ' ').slice(0, 19)} UTC
                </p>
              </div>

              <ul className="divide-y divide-rule border-t border-rule">
                {result.checks.map((check) => (
                  <li key={check.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-medium text-ink">{check.label}</p>
                      <p className="text-xs text-ink-muted leading-snug">{check.detail}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                        check.passed ? 'text-verified' : 'text-failed'
                      }`}
                    >
                      {check.passed ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                      {check.passed ? 'Pass' : 'Fail'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {result?.envelope && (
        <div className="pt-4 border-t border-rule space-y-4">
          <h3 className="font-serif text-xl font-semibold text-ink">
            Submitted Proof Certificate
          </h3>
          <ProofCertificate
            envelope={result.envelope}
            onChain={result.onChain}
            showActions={false}
          />
        </div>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Eye, EyeOff, Plus, Trash2, Loader2, ArrowLeft, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { ALLOWLISTED_PROVIDERS, CLAIM_PRESETS, SUPPORTED_CHAINS } from '@/lib/providers';
import type {
  ClaimPredicate,
  ClaimPresetId,
  OnChainRecord,
  PredicateOperator,
  SignedAttestationEnvelope,
  SupportedChainId,
} from '@/lib/types';
import { attachOnChainRecord, saveStoredProof } from '@/lib/storage';
import { ProofCertificate } from './ProofCertificate';

export function CreateProofForm() {
  const [projectName, setProjectName] = useState('Meridian Settlement Protocol');
  const [contractName, setContractName] = useState('SettlementVaultV3');
  const [contractAddress, setContractAddress] = useState(
    '0x71C95911E9a5D330f4D621842EC243EE13432928'
  );
  const [chainId, setChainId] = useState<SupportedChainId>('base-sepolia');
  const [commitHash, setCommitHash] = useState('9c4e21a7d0f3b82e5c1a4907d8e3b2f1a6c0d4e9');
  const [versionTag, setVersionTag] = useState('v3.2.0');
  const [providerId, setProviderId] = useState(ALLOWLISTED_PROVIDERS[0].id);
  const [apiToken, setApiToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [scenario, setScenario] = useState<'clean-pass' | 'has-high' | 'commit-mismatch'>(
    'clean-pass'
  );

  const [presetId, setPresetId] = useState<ClaimPresetId>('zero-critical-high');
  const [predicates, setPredicates] = useState<ClaimPredicate[]>(() =>
    CLAIM_PRESETS[1].buildPredicates(
      '9c4e21a7d0f3b82e5c1a4907d8e3b2f1a6c0d4e9',
      ALLOWLISTED_PROVIDERS[0].name
    )
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SignedAttestationEnvelope | null>(null);
  const [onChain, setOnChain] = useState<OnChainRecord | undefined>(undefined);

  const selectedProvider =
    ALLOWLISTED_PROVIDERS.find((p) => p.id === providerId) ?? ALLOWLISTED_PROVIDERS[0];

  const handlePresetChange = (nextPreset: ClaimPresetId) => {
    setPresetId(nextPreset);
    if (nextPreset === 'custom') return;
    const found = CLAIM_PRESETS.find((p) => p.id === nextPreset);
    if (found) {
      setPredicates(found.buildPredicates(commitHash, selectedProvider.name));
    }
  };

  const handleProviderChange = (nextProviderId: string) => {
    setProviderId(nextProviderId);
    const nextProvider =
      ALLOWLISTED_PROVIDERS.find((p) => p.id === nextProviderId) ?? ALLOWLISTED_PROVIDERS[0];
    if (presetId === 'commit-binding') {
      setPredicates((prev) =>
        prev.map((item) =>
          item.parsePath === '$.audit.auditorName'
            ? { ...item, expectedValue: nextProvider.name }
            : item
        )
      );
    }
  };

  const updatePredicate = (index: number, patch: Partial<ClaimPredicate>) => {
    setPresetId('custom');
    setPredicates((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const addPredicate = () => {
    setPresetId('custom');
    setPredicates((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        label: 'Medium findings at most 2',
        parsePath: '$.audit.mediumFindings',
        operator: 'lte',
        expectedValue: '2',
      },
    ]);
  };

  const removePredicate = (index: number) => {
    if (predicates.length <= 1) return;
    setPresetId('custom');
    setPredicates((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/audit/attest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName,
          contractName,
          contractAddress,
          chainId,
          commitHash,
          versionTag,
          providerId,
          apiToken,
          recipientAddress,
          scenario,
          predicates,
        }),
      });

      const data = (await res.json()) as {
        envelope?: SignedAttestationEnvelope;
        error?: string;
        details?: Array<{ path: string; message: string }>;
      };

      if (!res.ok || !data.envelope) {
        const detailMsg = data.details?.map((d) => d.message).join(' ') || '';
        throw new Error(detailMsg || data.error || 'Failed to generate attestation.');
      }

      saveStoredProof(data.envelope);
      setResult(data.envelope);
      setOnChain(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOnChainRecorded = (record: OnChainRecord) => {
    setOnChain(record);
    if (result) {
      attachOnChainRecord(result.proofHash, record);
    }
  };

  if (result) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 no-print">
          <button
            type="button"
            onClick={() => setResult(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Create another proof
          </button>
          <span className="text-xs text-ink-muted">
            Saved automatically to local Proof History
          </span>
        </div>

        <ProofCertificate
          envelope={result}
          onChain={onChain}
          onChainRecorded={handleOnChainRecorded}
        />
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Left 7 columns: Form Specification */}
      <div className="lg:col-span-7 space-y-10">
        {/* Section 01: Subject Contract */}
        <section className="space-y-5">
          <div className="border-b border-rule pb-3">
            <h2 className="font-serif text-xl font-semibold text-ink">
              01. Contract &amp; Revision Subject
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Identify the deployed smart contract and exact audited commit revision.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">Project name</span>
              <input
                type="text"
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Meridian Protocol"
                className="w-full px-3.5 py-2.5 text-sm bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">Contract name</span>
              <input
                type="text"
                required
                value={contractName}
                onChange={(e) => setContractName(e.target.value)}
                placeholder="SettlementVaultV3"
                className="w-full px-3.5 py-2.5 text-sm bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block sm:col-span-2 space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                Contract address (EVM)
              </span>
              <input
                type="text"
                required
                value={contractAddress}
                onChange={(e) => setContractAddress(e.target.value)}
                placeholder="0x..."
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none tabular-nums"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">Deployed chain</span>
              <select
                value={chainId}
                onChange={(e) => setChainId(e.target.value as SupportedChainId)}
                className="w-full px-3.5 py-2.5 text-sm bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              >
                {SUPPORTED_CHAINS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block sm:col-span-2 space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">Audited commit hash</span>
              <input
                type="text"
                required
                value={commitHash}
                onChange={(e) => setCommitHash(e.target.value)}
                placeholder="9c4e21a..."
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none tabular-nums"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">Version tag (optional)</span>
              <input
                type="text"
                value={versionTag}
                onChange={(e) => setVersionTag(e.target.value)}
                placeholder="v3.2.0"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              Bind recipient EVM address (optional)
            </span>
            <input
              type="text"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="0x... (leave blank for a publicly shareable proof)"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none tabular-nums"
            />
          </label>
        </section>

        {/* Section 02: Allowlisted Audit Provider */}
        <section className="space-y-5">
          <div className="border-b border-rule pb-3">
            <h2 className="font-serif text-xl font-semibold text-ink">
              02. Allowlisted Audit Provider
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Outbound requests are restricted strictly to pre-approved provider hosts. Credentials
              stay server-side and are stripped from every proof envelope.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">Audit provider</span>
              <select
                value={providerId}
                onChange={(e) => handleProviderChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              >
                {ALLOWLISTED_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                Demo response scenario
              </span>
              <select
                value={scenario}
                onChange={(e) =>
                  setScenario(e.target.value as 'clean-pass' | 'has-high' | 'commit-mismatch')
                }
                className="w-full px-3.5 py-2.5 text-sm bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              >
                <option value="clean-pass">Passed — zero critical &amp; high</option>
                <option value="has-high">Unresolved high finding (fail demo)</option>
                <option value="commit-mismatch">Commit hash mismatch (fail demo)</option>
              </select>
            </label>
          </div>

          <p className="text-xs text-ink-muted font-mono">
            GET https://{selectedProvider.host}
            {selectedProvider.sampleEndpoint}
          </p>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              Provider API token (masked, server-side only)
            </span>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Optional in demo mode — never stored or returned"
                autoComplete="off"
                className="w-full px-3.5 py-2.5 pr-10 text-sm font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Hide API token' : 'Reveal API token'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>
        </section>

        {/* Section 03: Claim Predicates */}
        <section className="space-y-5">
          <div className="border-b border-rule pb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                03. Claim Predicates
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                Define the exact JSONPath assertions evaluated inside the attestation.
              </p>
            </div>

            <button
              type="button"
              onClick={addPredicate}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cobalt hover:text-cobalt-hover whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add custom claim
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CLAIM_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset.id)}
                className={`px-3 py-1.5 text-xs font-medium border rounded-sm transition-colors whitespace-nowrap ${
                  presetId === preset.id
                    ? 'bg-ink text-white border-ink'
                    : 'bg-surface text-ink-secondary border-rule hover:border-rule-strong hover:text-ink'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-rule border-t border-b border-rule">
            {predicates.map((predicate, index) => (
              <div key={predicate.id} className="py-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    value={predicate.label}
                    onChange={(e) => updatePredicate(index, { label: e.target.value })}
                    aria-label="Claim label"
                    className="flex-1 text-sm font-medium text-ink bg-transparent border-b border-transparent focus:border-cobalt focus:outline-none py-0.5"
                  />
                  {predicates.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePredicate(index)}
                      aria-label="Remove claim"
                      className="text-ink-muted hover:text-failed transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="text"
                    value={predicate.parsePath}
                    onChange={(e) => updatePredicate(index, { parsePath: e.target.value })}
                    aria-label="JSONPath parsePath"
                    placeholder="$.audit.status"
                    className="sm:col-span-5 px-3 py-2 text-xs font-mono bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
                  />
                  <select
                    value={predicate.operator}
                    onChange={(e) =>
                      updatePredicate(index, { operator: e.target.value as PredicateOperator })
                    }
                    aria-label="Predicate operator"
                    className="sm:col-span-3 px-3 py-2 text-xs bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
                  >
                    <option value="eq">equals</option>
                    <option value="neq">not equals</option>
                    <option value="lte">at most</option>
                    <option value="gte">at least</option>
                    <option value="exists">exists</option>
                  </select>
                  <input
                    type="text"
                    value={predicate.operator === 'exists' ? 'true' : predicate.expectedValue}
                    disabled={predicate.operator === 'exists'}
                    onChange={(e) => updatePredicate(index, { expectedValue: e.target.value })}
                    aria-label="Expected value"
                    placeholder="Expected value"
                    className="sm:col-span-4 px-3 py-2 text-xs font-mono bg-surface border border-rule text-ink rounded-sm disabled:bg-recessed disabled:text-ink-muted focus:border-cobalt focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div className="p-4 border border-failed/30 bg-failed/5 text-sm text-failed">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover disabled:opacity-60 transition-colors rounded-sm whitespace-nowrap"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Attestation...
              </>
            ) : (
              'Generate Audit Proof'
            )}
          </button>
          <span className="text-xs text-ink-muted">
            Evaluates predicates on the server and outputs a signed JSON certificate.
          </span>
        </div>
      </div>

      {/* Right 5 columns: Sticky Attestation Spec Preview */}
      <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
        <div className="bg-surface border border-rule p-6 space-y-5">
          <div className="border-b border-rule pb-3.5 space-y-1">
            <h3 className="font-serif text-lg font-semibold text-ink">
              Attestation Request Specification
            </h3>
            <p className="text-xs text-ink-muted">
              Only these parameters are dispatched to the Primus zkTLS route handler.
            </p>
          </div>

          <dl className="space-y-3 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Target host</dt>
              <dd className="font-mono text-ink text-right truncate">{selectedProvider.host}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Method</dt>
              <dd className="font-mono text-ink">GET</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Authorization</dt>
              <dd className="font-mono text-ink">
                {apiToken ? 'Bearer •••••••• (masked)' : 'None (demo sandbox)'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Claimed paths</dt>
              <dd className="font-mono text-ink tabular-nums">{predicates.length} fields</dd>
            </div>
          </dl>

          <div className="border-t border-rule pt-4 space-y-2">
            <p className="text-xs font-medium text-ink">parsePath extraction list</p>
            <ul className="space-y-1.5 font-mono text-xs text-ink-secondary">
              {predicates.map((p) => (
                <li key={p.id} className="truncate">
                  {p.parsePath}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-rule pt-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-ink">
              <Lock className="w-3.5 h-3.5 text-ink-secondary" />
              <span>Fields never returned to browser</span>
            </div>
            <ul className="text-xs text-ink-muted space-y-1">
              <li>— Full PDF architecture diagrams &amp; flow references</li>
              <li>— Low-severity &amp; informational audit notes</li>
              <li>— Exploit PoC simulations &amp; reviewer emails</li>
              <li>— Raw API authorization header &amp; token</li>
            </ul>
          </div>
        </div>
      </aside>
    </form>
  );
}

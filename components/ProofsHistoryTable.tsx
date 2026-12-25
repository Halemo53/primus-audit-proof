'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, X, Trash2, ExternalLink, Search, Download } from 'lucide-react';
import { ALLOWLISTED_PROVIDERS, SUPPORTED_CHAINS } from '@/lib/providers';
import type { StoredAuditProof } from '@/lib/types';
import { deleteStoredProof, loadStoredProofs, truncateHash } from '@/lib/storage';

export function ProofsHistoryTable() {
  const [proofs, setProofs] = useState<StoredAuditProof[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [chainFilter, setChainFilter] = useState('all');

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setProofs(loadStoredProofs());
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proofs.filter((record) => {
      const env = record.envelope;
      if (providerFilter !== 'all' && env.provider.id !== providerFilter) return false;
      if (chainFilter !== 'all' && env.subject.chainId !== chainFilter) return false;
      if (statusFilter === 'passed' && !env.allPassed) return false;
      if (statusFilter === 'failed' && env.allPassed) return false;
      if (q) {
        const haystack = [
          env.subject.projectName,
          env.subject.contractName,
          env.subject.contractAddress,
          env.subject.commitHash,
          env.proofHash,
          env.provider.name,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [proofs, query, providerFilter, statusFilter, chainFilter]);

  const handleDelete = (proofHash: string) => {
    const next = deleteStoredProof(proofHash);
    setProofs(next);
  };

  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'primus-audit-proofs-ledger.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (!loaded) {
    return (
      <div className="border border-rule bg-surface divide-y divide-rule">
        {[1, 2, 3].map((i) => (
          <div key={i} className="px-6 py-5 h-16 animate-pulse bg-recessed/30" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-rule">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter project, address, commit, hash..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
            />
          </div>

          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            aria-label="Filter by audit provider"
            className="px-3 py-2 text-xs bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
          >
            <option value="all">All providers</option>
            {ALLOWLISTED_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={chainFilter}
            onChange={(e) => setChainFilter(e.target.value)}
            aria-label="Filter by chain"
            className="px-3 py-2 text-xs bg-surface border border-rule text-ink rounded-sm focus:border-cobalt focus:outline-none"
          >
            <option value="all">All chains</option>
            {SUPPORTED_CHAINS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center border border-rule bg-paper p-0.5 rounded-sm"
            role="group"
            aria-label="Filter by verdict status"
          >
            {(['all', 'passed', 'failed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-surface border border-rule text-ink hover:border-rule-strong rounded-sm whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        )}
      </div>

      {/* Empty state */}
      {proofs.length === 0 ? (
        <div className="bg-surface border border-rule px-6 py-16 text-center space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-ink">No saved audit proofs yet</h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
            Proofs you generate are stored locally in your browser so you can filter, verify,
            export, or record them on-chain later.
          </p>
          <div className="pt-2">
            <Link
              href="/create"
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors rounded-sm"
            >
              Create First Audit Proof
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-rule px-6 py-12 text-center space-y-2">
          <p className="text-sm font-medium text-ink">No proofs match the current filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setProviderFilter('all');
              setStatusFilter('all');
              setChainFilter('all');
            }}
            className="text-xs text-cobalt underline underline-offset-4"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-rule overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-rule bg-recessed/40 text-xs text-ink-muted">
                <th className="py-3 px-4 font-medium">Project &amp; Contract</th>
                <th className="py-3 px-4 font-medium">Provider</th>
                <th className="py-3 px-4 font-medium">Chain</th>
                <th className="py-3 px-4 font-medium">Proof Hash</th>
                <th className="py-3 px-4 font-medium">Verdict</th>
                <th className="py-3 px-4 font-medium">Issued</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {filtered.map((record) => {
                const env = record.envelope;
                return (
                  <tr
                    key={env.proofHash}
                    className="hover:bg-recessed/25 transition-colors align-middle"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-ink">{env.subject.projectName}</p>
                      <p className="font-mono text-xs text-ink-muted tabular-nums">
                        {env.subject.contractName} · {truncateHash(env.subject.contractAddress, 6, 4)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-ink-secondary whitespace-nowrap">
                      {env.provider.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-ink-secondary whitespace-nowrap">
                      {env.subject.chainName}
                      {record.onChain ? ' · anchored' : ''}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                      {truncateHash(env.proofHash, 8, 6)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          env.allPassed ? 'text-verified' : 'text-failed'
                        }`}
                      >
                        {env.allPassed ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <X className="w-3.5 h-3.5" />
                        )}
                        {env.allPassed ? 'Passed' : 'Failed'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted whitespace-nowrap tabular-nums">
                      {env.issuedAt.slice(0, 10)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          href={`/verify?hash=${encodeURIComponent(env.proofHash)}`}
                          aria-label={`Verify ${env.subject.projectName}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:text-cobalt-hover"
                        >
                          Verify
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(env.proofHash)}
                          aria-label={`Delete ${env.subject.projectName}`}
                          className="text-ink-muted hover:text-failed transition-colors p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

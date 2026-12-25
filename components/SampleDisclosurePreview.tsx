'use client';

import { useState } from 'react';
import { Check, EyeOff, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type PreviewTab = 'certificate' | 'redacted';

export function SampleDisclosurePreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('certificate');

  return (
    <div className="bg-surface border border-rule flex flex-col h-full">
      {/* Top spec strip with interactive view switch */}
      <div className="px-5 py-3.5 border-b border-rule flex flex-wrap items-center justify-between gap-3 bg-recessed/50">
        <span className="font-mono text-xs text-ink-secondary">
          Specimen · prm_84f2c91a03de
        </span>
        <div
          className="inline-flex items-center border border-rule bg-paper p-0.5 rounded-sm"
          role="tablist"
          aria-label="Preview disclosure mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'certificate'}
            onClick={() => setActiveTab('certificate')}
            className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'certificate'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Proven Claims
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'redacted'}
            onClick={() => setActiveTab('redacted')}
            className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'redacted'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Kept Private
          </button>
        </div>
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {activeTab === 'certificate' ? (
            <motion.div
              key="certificate"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              <div className="space-y-1.5 border-b border-rule pb-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-ink">
                    Meridian Settlement Vault
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-verified whitespace-nowrap">
                    <Check className="w-3.5 h-3.5" />
                    Verified
                  </span>
                </div>
                <p className="text-xs text-ink-muted font-mono tabular-nums">
                  0x71C9...49E2 · Base Sepolia · commit 9c4e21a
                </p>
              </div>

              <dl className="divide-y divide-rule text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <dt className="font-mono text-xs text-ink-secondary">$.audit.status</dt>
                    <dd className="text-xs text-ink-muted mt-0.5">Equals &quot;passed&quot;</dd>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-verified whitespace-nowrap">
                    <Check className="w-3.5 h-3.5" />
                    Pass
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <dt className="font-mono text-xs text-ink-secondary">
                      $.audit.criticalFindings
                    </dt>
                    <dd className="text-xs text-ink-muted mt-0.5">Equals 0</dd>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-verified whitespace-nowrap">
                    <Check className="w-3.5 h-3.5" />
                    Pass
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <dt className="font-mono text-xs text-ink-secondary">$.audit.highFindings</dt>
                    <dd className="text-xs text-ink-muted mt-0.5">Equals 0</dd>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-verified whitespace-nowrap">
                    <Check className="w-3.5 h-3.5" />
                    Pass
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <dt className="font-mono text-xs text-ink-secondary">
                      $.audit.auditedCommitHash
                    </dt>
                    <dd className="text-xs text-ink-muted mt-0.5">Matches commit 9c4e21a</dd>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-verified whitespace-nowrap">
                    <Check className="w-3.5 h-3.5" />
                    Pass
                  </span>
                </div>
              </dl>
            </motion.div>
          ) : (
            <motion.div
              key="redacted"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <div className="space-y-1.5 border-b border-rule pb-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-ink">
                    Redacted From Attestation
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary whitespace-nowrap">
                    <Lock className="w-3.5 h-3.5" />
                    Server-only
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  Fields remain strictly inside the audit API response and are never emitted.
                </p>
              </div>

              <ul className="divide-y divide-rule text-sm">
                {[
                  {
                    field: 'privateReportBody.architectureDiagramRef',
                    reason: 'Internal vault settlement topology',
                  },
                  {
                    field: 'privateReportBody.minorFindingsDetail',
                    reason: 'Low & informational remediation notes',
                  },
                  {
                    field: 'privateReportBody.exploitVectorSimulation',
                    reason: 'Unpublished PoC trace withheld',
                  },
                  {
                    field: 'Authorization: Bearer ********',
                    reason: 'Provider API token stripped pre-hash',
                  },
                ].map((item) => (
                  <li key={item.field} className="py-2.5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-ink truncate">{item.field}</p>
                      <p className="text-xs text-ink-muted mt-0.5">{item.reason}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-ink-muted shrink-0">
                      <EyeOff className="w-3.5 h-3.5" />
                      Hidden
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pt-4 mt-5 border-t border-rule flex items-center justify-between gap-4 text-xs text-ink-muted font-mono tabular-nums">
          <span className="truncate">0x9a4b71f3...e21c880d</span>
          <span className="whitespace-nowrap">Issued 2026-12-18</span>
        </div>
      </div>
    </div>
  );
}

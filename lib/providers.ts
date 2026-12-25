import type { AuditProviderMeta, ChainConfig, ClaimPredicate, ClaimPresetId } from './types';

export const SUPPORTED_CHAINS: ChainConfig[] = [
  {
    id: 'base-sepolia',
    name: 'Base Sepolia',
    shortName: 'Base Sepolia',
    numericChainId: 84532,
    hexChainId: '0x14a34',
    explorerUrl: 'https://sepolia.basescan.org',
    isTestnet: true,
    registryAddress: process.env.NEXT_PUBLIC_REGISTRY_ADDRESS_BASE_SEPOLIA || undefined,
  },
  {
    id: 'bsc-testnet',
    name: 'BNB Chain Testnet',
    shortName: 'BNB Testnet',
    numericChainId: 97,
    hexChainId: '0x61',
    explorerUrl: 'https://testnet.bscscan.com',
    isTestnet: true,
    registryAddress: process.env.NEXT_PUBLIC_REGISTRY_ADDRESS_BSC_TESTNET || undefined,
  },
  {
    id: 'ethereum',
    name: 'Ethereum Mainnet',
    shortName: 'Ethereum',
    numericChainId: 1,
    hexChainId: '0x1',
    explorerUrl: 'https://etherscan.io',
    isTestnet: false,
  },
  {
    id: 'base',
    name: 'Base Mainnet',
    shortName: 'Base',
    numericChainId: 8453,
    hexChainId: '0x2105',
    explorerUrl: 'https://basescan.org',
    isTestnet: false,
  },
  {
    id: 'arbitrum',
    name: 'Arbitrum One',
    shortName: 'Arbitrum',
    numericChainId: 42161,
    hexChainId: '0xa4b1',
    explorerUrl: 'https://arbiscan.io',
    isTestnet: false,
  },
  {
    id: 'bsc',
    name: 'BNB Smart Chain',
    shortName: 'BNB Chain',
    numericChainId: 56,
    hexChainId: '0x38',
    explorerUrl: 'https://bscscan.com',
    isTestnet: false,
  },
];

export const ALLOWLISTED_PROVIDERS: AuditProviderMeta[] = [
  {
    id: 'primus-demo-lab',
    name: 'Primus Demo Audit Lab',
    host: 'audit-api.primus-demo.local',
    apiBaseUrl: 'https://audit-api.primus-demo.local',
    sampleEndpoint: '/v1/contracts/latest/verdict',
    description: 'Deterministic sandbox provider simulating a full smart contract audit verdict API with redacted findings.',
    mode: 'demo-mock',
    supportedPaths: [
      { path: '$.audit.status', label: 'Audit Status', type: 'string' },
      { path: '$.audit.criticalFindings', label: 'Critical Findings', type: 'number' },
      { path: '$.audit.highFindings', label: 'High Findings', type: 'number' },
      { path: '$.audit.mediumFindings', label: 'Medium Findings', type: 'number' },
      { path: '$.audit.auditorName', label: 'Auditor Firm', type: 'string' },
      { path: '$.audit.auditedCommitHash', label: 'Audited Commit Hash', type: 'string' },
      { path: '$.audit.completedAt', label: 'Completion Timestamp', type: 'timestamp' },
    ],
  },
  {
    id: 'sentinel-research',
    name: 'Sentinel Security Research',
    host: 'api.sentinel-research.example',
    apiBaseUrl: 'https://api.sentinel-research.example',
    sampleEndpoint: '/v2/attestations/summary',
    description: 'Allowlisted institutional review desk endpoint. Runs deterministic mock telemetry when API token is absent.',
    mode: 'demo-mock',
    supportedPaths: [
      { path: '$.audit.status', label: 'Audit Status', type: 'string' },
      { path: '$.audit.criticalFindings', label: 'Critical Findings', type: 'number' },
      { path: '$.audit.highFindings', label: 'High Findings', type: 'number' },
      { path: '$.audit.auditorName', label: 'Auditor Firm', type: 'string' },
      { path: '$.audit.auditedCommitHash', label: 'Audited Commit Hash', type: 'string' },
      { path: '$.audit.completedAt', label: 'Completion Timestamp', type: 'timestamp' },
    ],
  },
  {
    id: 'veritas-formal',
    name: 'Veritas Formal Verification',
    host: 'registry.veritas-formal.example',
    apiBaseUrl: 'https://registry.veritas-formal.example',
    sampleEndpoint: '/v1/proofs/audit-status',
    description: 'Formal verification & invariant check provider. Only exposes scalar pass/fail verdicts and counts.',
    mode: 'demo-mock',
    supportedPaths: [
      { path: '$.audit.status', label: 'Audit Status', type: 'string' },
      { path: '$.audit.criticalFindings', label: 'Critical Findings', type: 'number' },
      { path: '$.audit.highFindings', label: 'High Findings', type: 'number' },
      { path: '$.audit.auditorName', label: 'Auditor Firm', type: 'string' },
      { path: '$.audit.auditedCommitHash', label: 'Audited Commit Hash', type: 'string' },
      { path: '$.audit.completedAt', label: 'Completion Timestamp', type: 'timestamp' },
    ],
  },
  {
    id: 'bounty-shield',
    name: 'BountyShield Triage API',
    host: 'triage.bountyshield.example',
    apiBaseUrl: 'https://triage.bountyshield.example',
    sampleEndpoint: '/v1/programs/severity-summary',
    description: 'Bug bounty program severity summary endpoint proving zero unresolved critical disclosures.',
    mode: 'demo-mock',
    supportedPaths: [
      { path: '$.audit.status', label: 'Audit Status', type: 'string' },
      { path: '$.audit.criticalFindings', label: 'Critical Findings', type: 'number' },
      { path: '$.audit.highFindings', label: 'High Findings', type: 'number' },
      { path: '$.audit.auditorName', label: 'Auditor Firm', type: 'string' },
      { path: '$.audit.completedAt', label: 'Completion Timestamp', type: 'timestamp' },
    ],
  },
];

export const ALLOWLISTED_HOSTS = new Set(ALLOWLISTED_PROVIDERS.map((p) => p.host));

export function getProviderById(id: string): AuditProviderMeta | undefined {
  return ALLOWLISTED_PROVIDERS.find((p) => p.id === id);
}

export function getChainById(id: string): ChainConfig | undefined {
  return SUPPORTED_CHAINS.find((c) => c.id === id);
}

export const CLAIM_PRESETS: Array<{
  id: ClaimPresetId;
  label: string;
  description: string;
  buildPredicates: (commitHash: string, auditorName: string) => ClaimPredicate[];
}> = [
  {
    id: 'standard-pass',
    label: 'Standard Pass Verdict',
    description: 'Proves audit passed, zero critical findings, and completion timestamp exists.',
    buildPredicates: () => [
      {
        id: 'status-passed',
        label: 'Audit status equals passed',
        parsePath: '$.audit.status',
        operator: 'eq',
        expectedValue: 'passed',
      },
      {
        id: 'critical-zero',
        label: 'Critical findings equal zero',
        parsePath: '$.audit.criticalFindings',
        operator: 'eq',
        expectedValue: '0',
      },
      {
        id: 'completed-exists',
        label: 'Completion date recorded',
        parsePath: '$.audit.completedAt',
        operator: 'exists',
        expectedValue: 'true',
      },
    ],
  },
  {
    id: 'zero-critical-high',
    label: 'Zero Critical & High',
    description: 'Proves no unresolved critical or high-severity issues remain open.',
    buildPredicates: () => [
      {
        id: 'status-passed',
        label: 'Audit status equals passed',
        parsePath: '$.audit.status',
        operator: 'eq',
        expectedValue: 'passed',
      },
      {
        id: 'critical-zero',
        label: 'Critical findings equal zero',
        parsePath: '$.audit.criticalFindings',
        operator: 'eq',
        expectedValue: '0',
      },
      {
        id: 'high-zero',
        label: 'High findings equal zero',
        parsePath: '$.audit.highFindings',
        operator: 'eq',
        expectedValue: '0',
      },
      {
        id: 'completed-exists',
        label: 'Completion date recorded',
        parsePath: '$.audit.completedAt',
        operator: 'exists',
        expectedValue: 'true',
      },
    ],
  },
  {
    id: 'commit-binding',
    label: 'Commit & Firm Binding',
    description: 'Binds the passed verdict directly to the exact audited commit hash and firm.',
    buildPredicates: (commitHash, auditorName) => [
      {
        id: 'status-passed',
        label: 'Audit status equals passed',
        parsePath: '$.audit.status',
        operator: 'eq',
        expectedValue: 'passed',
      },
      {
        id: 'critical-zero',
        label: 'Critical findings equal zero',
        parsePath: '$.audit.criticalFindings',
        operator: 'eq',
        expectedValue: '0',
      },
      {
        id: 'high-zero',
        label: 'High findings equal zero',
        parsePath: '$.audit.highFindings',
        operator: 'eq',
        expectedValue: '0',
      },
      {
        id: 'commit-match',
        label: 'Audited commit matches expected',
        parsePath: '$.audit.auditedCommitHash',
        operator: 'eq',
        expectedValue: commitHash || '0x0000000',
      },
      {
        id: 'auditor-match',
        label: 'Auditor firm matches allowlist',
        parsePath: '$.audit.auditorName',
        operator: 'eq',
        expectedValue: auditorName,
      },
    ],
  },
];

/**
 * Generates a realistic server-side audit report payload for demo mode.
 * Sensitive internal fields (architecture notes, minor findings, exploit PoCs,
 * reviewer notes) exist strictly inside the server boundary and are NEVER
 * returned to the browser.
 */
export function buildDeterministicMockReport(params: {
  provider: AuditProviderMeta;
  contractAddress: string;
  commitHash: string;
  scenario?: 'clean-pass' | 'has-high' | 'commit-mismatch';
}) {
  const scenario = params.scenario ?? 'clean-pass';
  const normalizedCommit =
    scenario === 'commit-mismatch'
      ? `${params.commitHash.slice(0, Math.max(4, params.commitHash.length - 4))}f9a2`
      : params.commitHash;

  const status = scenario === 'has-high' ? 'remediation_required' : 'passed';
  const highFindings = scenario === 'has-high' ? 1 : 0;

  return {
    audit: {
      reportId: `AUD-${params.provider.id.slice(0, 3).toUpperCase()}-2026-0418`,
      status,
      auditorName: params.provider.name,
      targetContract: params.contractAddress.toLowerCase(),
      auditedCommitHash: normalizedCommit,
      criticalFindings: 0,
      highFindings,
      mediumFindings: 2,
      lowFindings: 5,
      informationalFindings: 8,
      completedAt: '2026-12-18T16:40:00Z',
    },
    // Private sections retained strictly on the server (redacted from attestation output)
    privateReportBody: {
      architectureDiagramRef: 'internal://vault-core/settlement-flow-v3.pdf',
      internalReviewerNotes: 'Upgrade timelock guard verified; keeper role assumptions remain confidential.',
      minorFindingsDetail: [
        'L-01: Rounding dust accumulation in multi-hop fee splitter',
        'L-02: Missing zero-address validation on optional treasury sink',
        'I-01: Gas optimization opportunity in packed storage slot 4',
      ],
      exploitVectorSimulation: 'Re-entrancy simulation trace withheld pending downstream partner upgrade.',
      signedLeadReviewerEmail: 'reviewer-desk@internal-audit.invalid',
      internalRiskScore: 14,
    },
  };
}

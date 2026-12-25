export type SupportedChainId = 'ethereum' | 'base' | 'base-sepolia' | 'bsc' | 'bsc-testnet' | 'arbitrum';

export type PredicateOperator = 'eq' | 'neq' | 'lte' | 'gte' | 'exists';

export type ClaimPresetId = 'standard-pass' | 'zero-critical-high' | 'commit-binding' | 'custom';

export interface ChainConfig {
  id: SupportedChainId;
  name: string;
  shortName: string;
  numericChainId: number;
  hexChainId: string;
  explorerUrl: string;
  isTestnet: boolean;
  registryAddress?: string;
}

export interface AuditProviderMeta {
  id: string;
  name: string;
  host: string;
  apiBaseUrl: string;
  sampleEndpoint: string;
  description: string;
  mode: 'demo-mock' | 'allowlisted-live';
  supportedPaths: Array<{
    path: string;
    label: string;
    type: 'string' | 'number' | 'timestamp';
  }>;
}

export interface ClaimPredicate {
  id: string;
  label: string;
  parsePath: string;
  operator: PredicateOperator;
  expectedValue: string;
}

export interface EvaluatedClaim {
  id: string;
  label: string;
  parsePath: string;
  operator: PredicateOperator;
  expectedValue: string;
  observedValue: string | number | boolean | null;
  passed: boolean;
  fieldCommitment: string;
}

export interface OnChainRecord {
  chainId: SupportedChainId;
  chainName: string;
  contractAddress: string;
  txHash: string;
  blockNumber: number;
  recordedAt: string;
  mode: 'mock' | 'live';
  explorerUrl?: string;
}

export type AttestationMode = 'primus-live' | 'demo-simulated';

export interface SignedAttestationEnvelope {
  protocol: 'primus-zktls-audit-proof';
  schemaVersion: '1.0';
  attestationId: string;
  attestationMode: AttestationMode;
  proofHash: string;
  requestDigest: string;
  responseCommitment: string;
  signature: string;
  signerId: string;
  issuedAt: string;
  expiresAt: string;
  provider: {
    id: string;
    name: string;
    endpointHost: string;
    endpointPath: string;
    method: 'GET';
  };
  subject: {
    projectName: string;
    contractName: string;
    contractAddress: string;
    chainId: SupportedChainId;
    chainName: string;
    commitHash: string;
    versionTag?: string;
    recipientAddress?: string;
  };
  claims: EvaluatedClaim[];
  allPassed: boolean;
  redactedFieldCount: number;
  redactedCategories: string[];
}

export interface StoredAuditProof {
  id: string;
  savedAt: string;
  envelope: SignedAttestationEnvelope;
  onChain?: OnChainRecord;
}

export interface AttestRequestPayload {
  projectName: string;
  contractName: string;
  contractAddress: string;
  chainId: SupportedChainId;
  commitHash: string;
  versionTag?: string;
  providerId: string;
  apiToken?: string;
  recipientAddress?: string;
  scenario?: 'clean-pass' | 'has-high' | 'commit-mismatch';
  predicates: ClaimPredicate[];
}

export interface VerifyCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface VerifyResult {
  valid: boolean;
  mode: AttestationMode | 'unknown';
  status: 'verified' | 'tampered' | 'not-found' | 'expired' | 'invalid-format';
  checkedAt: string;
  proofHash?: string;
  summary: string;
  checks: VerifyCheckItem[];
  envelope?: SignedAttestationEnvelope;
  onChain?: OnChainRecord;
}

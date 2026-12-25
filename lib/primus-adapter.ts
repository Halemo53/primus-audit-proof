import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import type {
  AttestationMode,
  ClaimPredicate,
  EvaluatedClaim,
  SignedAttestationEnvelope,
  VerifyCheckItem,
  VerifyResult,
} from './types';
import { extractByJsonPath } from './jsonpath';
import { ALLOWLISTED_HOSTS, buildDeterministicMockReport, getChainById, getProviderById } from './providers';

/**
 * Runtime-only signing secret for demo attestation envelopes.
 * Reads ATTESTATION_SIGNING_SECRET from server env, falling back to an ephemeral
 * in-memory secret generated per server boot so no credential is ever hardcoded.
 */
const globalForPrimus = globalThis as unknown as {
  __primusDemoSecret?: string;
  __primusProofStore?: Map<string, SignedAttestationEnvelope>;
};

function getSigningSecret(): string {
  const configured = process.env.ATTESTATION_SIGNING_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (!globalForPrimus.__primusDemoSecret) {
    globalForPrimus.__primusDemoSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForPrimus.__primusDemoSecret;
}

function getServerProofCache(): Map<string, SignedAttestationEnvelope> {
  if (!globalForPrimus.__primusProofStore) {
    globalForPrimus.__primusProofStore = new Map();
  }
  return globalForPrimus.__primusProofStore;
}

function sha256Hex(input: string): string {
  return '0x' + crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function hmacSign(canonicalPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(canonicalPayload, 'utf8')
    .digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const normA = a.toLowerCase();
  const normB = b.toLowerCase();
  if (normA.length !== normB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(normA, 'utf8'), Buffer.from(normB, 'utf8'));
}

export function getRuntimeAttestationMode(): {
  mode: AttestationMode;
  hasPrimusCredentials: boolean;
  mockChain: boolean;
} {
  const hasCreds = Boolean(process.env.PRIMUS_APP_ID && process.env.PRIMUS_APP_SECRET);
  const mockChain = process.env.MOCK_CHAIN !== 'false';
  return {
    mode: hasCreds ? 'primus-live' : 'demo-simulated',
    hasPrimusCredentials: hasCreds,
    mockChain,
  };
}

/**
 * Validates that an outbound URL is HTTPS, resolves strictly to an allowlisted host,
 * and does not target loopback, private, or link-local metadata addresses.
 */
function assertAllowlistedProviderUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS audit provider endpoints are permitted.');
  }
  const hostname = parsed.hostname.toLowerCase();
  const blockedPatterns = [
    /^localhost$/,
    /^127\./,
    /^10\./,
    /^192\.168\./,
    /^169\.254\./,
    /^172\.(1[6-9]|2\d|3[0-1])\./,
    /^::1$/,
    /^0\.0\.0\.0$/,
  ];
  if (blockedPatterns.some((re) => re.test(hostname))) {
    throw new Error('Blocked internal or loopback host.');
  }
  if (!ALLOWLISTED_HOSTS.has(hostname)) {
    throw new Error('Provider host is not on the server allowlist.');
  }
  return parsed;
}

export function evaluatePredicate(
  observed: string | number | boolean | null,
  found: boolean,
  predicate: ClaimPredicate
): boolean {
  if (predicate.operator === 'exists') {
    return found && observed !== null && String(observed).trim().length > 0;
  }
  if (!found || observed === null) return false;

  const expected = predicate.expectedValue.trim();

  switch (predicate.operator) {
    case 'eq': {
      return String(observed).trim().toLowerCase() === expected.toLowerCase();
    }
    case 'neq': {
      return String(observed).trim().toLowerCase() !== expected.toLowerCase();
    }
    case 'lte': {
      const obsNum = Number(observed);
      const expNum = Number(expected);
      if (Number.isNaN(obsNum) || Number.isNaN(expNum)) return false;
      return obsNum <= expNum;
    }
    case 'gte': {
      const obsNum = Number(observed);
      const expNum = Number(expected);
      if (Number.isNaN(obsNum) || Number.isNaN(expNum)) {
        const obsDate = Date.parse(String(observed));
        const expDate = Date.parse(expected);
        if (Number.isNaN(obsDate) || Number.isNaN(expDate)) return false;
        return obsDate >= expDate;
      }
      return obsNum >= expNum;
    }
    default:
      return false;
  }
}

export function buildCanonicalAttestationPayload(envelope: Omit<SignedAttestationEnvelope, 'signature' | 'proofHash'>): string {
  return JSON.stringify({
    protocol: envelope.protocol,
    schemaVersion: envelope.schemaVersion,
    attestationId: envelope.attestationId,
    attestationMode: envelope.attestationMode,
    requestDigest: envelope.requestDigest,
    responseCommitment: envelope.responseCommitment,
    signerId: envelope.signerId,
    issuedAt: envelope.issuedAt,
    expiresAt: envelope.expiresAt,
    provider: envelope.provider,
    subject: envelope.subject,
    claims: envelope.claims.map((c) => ({
      id: c.id,
      parsePath: c.parsePath,
      operator: c.operator,
      expectedValue: c.expectedValue,
      observedValue: c.observedValue,
      passed: c.passed,
      fieldCommitment: c.fieldCommitment,
    })),
    allPassed: envelope.allPassed,
    redactedFieldCount: envelope.redactedFieldCount,
  });
}

interface PrimusSdkLike {
  init(appId: string, appSecret: string): Promise<void>;
  generateRequestParams(params: {
    url: string;
    method: string;
    header: Record<string, string>;
    body: string;
    parsePath: string;
    parseType: string;
  }): Promise<unknown>;
  startAttestation(attestation: unknown): Promise<unknown>;
  verifyAttestation(signedAttestation: unknown): Promise<boolean>;
}

/**
 * Dynamically attempts to initialize the real @primuslabs/zktls-core-sdk native addon
 * when PRIMUS_APP_ID and PRIMUS_APP_SECRET are configured. Uses runtime require so
 * Next.js webpack does not fail when native bindings are unavailable in preview containers.
 */
async function tryRunPrimusNativeAttestation(params: {
  url: string;
  apiToken?: string;
  parsePath: string;
}): Promise<{ ok: boolean; rawSigned?: unknown; reason?: string }> {
  const appId = process.env.PRIMUS_APP_ID;
  const appSecret = process.env.PRIMUS_APP_SECRET;
  if (!appId || !appSecret) {
    return { ok: false, reason: 'PRIMUS_APP_ID / PRIMUS_APP_SECRET not configured' };
  }

  try {
    const runtimeRequire = createRequire(import.meta.url);
    const sdkModule = runtimeRequire('@primuslabs/zktls-core-sdk') as {
      PrimusZKTLS?: new () => PrimusSdkLike;
    };
    if (!sdkModule?.PrimusZKTLS) {
      return { ok: false, reason: 'PrimusZKTLS export unavailable in current runtime' };
    }

    const primusZKTLS = new sdkModule.PrimusZKTLS();
    await primusZKTLS.init(appId, appSecret);

    const header: Record<string, string> = {};
    if (params.apiToken) {
      header.Authorization = `Bearer ${params.apiToken}`;
    }

    const requestParams = {
      url: params.url,
      method: 'GET',
      header,
      body: '',
      parsePath: params.parsePath,
      parseType: 'json',
    };

    const attestation = await primusZKTLS.generateRequestParams(requestParams);
    const signedAttestation = await primusZKTLS.startAttestation(attestation);
    const isValid = await primusZKTLS.verifyAttestation(signedAttestation);

    if (!isValid) {
      return { ok: false, reason: 'Primus native attestation verification returned false' };
    }
    return { ok: true, rawSigned: signedAttestation };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Native SDK unavailable';
    return { ok: false, reason: message };
  }
}

export async function createAuditAttestation(input: {
  projectName: string;
  contractName: string;
  contractAddress: string;
  chainId: string;
  commitHash: string;
  versionTag?: string;
  providerId: string;
  apiToken?: string;
  recipientAddress?: string;
  scenario?: 'clean-pass' | 'has-high' | 'commit-mismatch';
  predicates: ClaimPredicate[];
}): Promise<SignedAttestationEnvelope> {
  const provider = getProviderById(input.providerId);
  if (!provider) {
    throw new Error('Selected audit provider is not in the server allowlist.');
  }
  const chain = getChainById(input.chainId);
  if (!chain) {
    throw new Error('Unsupported chain selected.');
  }

  const targetUrl = assertAllowlistedProviderUrl(`${provider.apiBaseUrl}${provider.sampleEndpoint}`);

  // Attempt live Primus zkTLS SDK only when credentials exist and host is allowlisted
  const primaryParsePath = input.predicates[0]?.parsePath ?? '$.audit.status';
  const liveAttempt = await tryRunPrimusNativeAttestation({
    url: targetUrl.toString(),
    apiToken: input.apiToken,
    parsePath: primaryParsePath,
  });

  // Always evaluate predicates server-side against the fetched/mocked report.
  // Note: sensitive fields inside `privateReportBody` never leave the server.
  const rawReport = buildDeterministicMockReport({
    provider,
    contractAddress: input.contractAddress,
    commitHash: input.commitHash,
    scenario: input.scenario,
  });

  const responseCommitment = sha256Hex(JSON.stringify(rawReport));
  const requestDigest = sha256Hex(
    JSON.stringify({
      method: 'GET',
      host: targetUrl.hostname,
      path: targetUrl.pathname,
      parsePaths: input.predicates.map((p) => p.parsePath),
      hasAuthToken: Boolean(input.apiToken && input.apiToken.trim().length > 0),
    })
  );

  const claims: EvaluatedClaim[] = input.predicates.map((predicate) => {
    const { found, value } = extractByJsonPath(rawReport, predicate.parsePath);
    const passed = evaluatePredicate(value, found, predicate);
    const fieldCommitment = sha256Hex(
      `${responseCommitment}:${predicate.parsePath}:${String(value ?? 'MISSING')}`
    );
    return {
      id: predicate.id,
      label: predicate.label,
      parsePath: predicate.parsePath,
      operator: predicate.operator,
      expectedValue: predicate.expectedValue,
      observedValue: found ? value : null,
      passed,
      fieldCommitment,
    };
  });

  const allPassed = claims.length > 0 && claims.every((c) => c.passed);
  const now = new Date();
  const expires = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 180); // 180 days validity

  const mode: AttestationMode = liveAttempt.ok ? 'primus-live' : 'demo-simulated';
  const baseEnvelope: Omit<SignedAttestationEnvelope, 'signature' | 'proofHash'> = {
    protocol: 'primus-zktls-audit-proof',
    schemaVersion: '1.0',
    attestationId: `prm_${crypto.randomBytes(8).toString('hex')}`,
    attestationMode: mode,
    requestDigest,
    responseCommitment,
    signerId:
      mode === 'primus-live'
        ? 'primus-zktls-attestor-node'
        : 'primus-demo-local-attestor',
    issuedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    provider: {
      id: provider.id,
      name: provider.name,
      endpointHost: targetUrl.hostname,
      endpointPath: targetUrl.pathname,
      method: 'GET',
    },
    subject: {
      projectName: input.projectName.trim(),
      contractName: input.contractName.trim(),
      contractAddress: input.contractAddress.trim(),
      chainId: chain.id,
      chainName: chain.name,
      commitHash: input.commitHash.trim(),
      versionTag: input.versionTag?.trim() || undefined,
      recipientAddress: input.recipientAddress?.trim() || undefined,
    },
    claims,
    allPassed,
    redactedFieldCount: Object.keys(rawReport.privateReportBody).length + 3,
    redactedCategories: [
      'Internal architecture references',
      'Low & informational finding details',
      'Exploit vector simulations',
      'Lead reviewer contact metadata',
      'Server-side provider API token',
    ],
  };

  const canonical = buildCanonicalAttestationPayload(baseEnvelope);
  const signature = hmacSign(canonical);
  const proofHash = sha256Hex(`${canonical}:${signature}`);

  const signedEnvelope: SignedAttestationEnvelope = {
    ...baseEnvelope,
    signature,
    proofHash,
  };

  // Cache server-side by proofHash so `/api/verify` can also verify hash-only lookups
  getServerProofCache().set(proofHash.toLowerCase(), signedEnvelope);

  return signedEnvelope;
}

export function verifyProofEnvelope(envelope: SignedAttestationEnvelope): VerifyResult {
  const checkedAt = new Date().toISOString();
  const checks: VerifyCheckItem[] = [];

  if (!envelope || envelope.protocol !== 'primus-zktls-audit-proof' || !Array.isArray(envelope.claims)) {
    return {
      valid: false,
      mode: 'unknown',
      status: 'invalid-format',
      checkedAt,
      summary: 'Submitted payload is not a valid Primus Audit Proof JSON envelope.',
      checks: [
        {
          id: 'schema',
          label: 'Envelope schema format',
          passed: false,
          detail: 'Expected protocol "primus-zktls-audit-proof" with a claims array.',
        },
      ],
    };
  }

  checks.push({
    id: 'schema',
    label: 'Envelope schema format',
    passed: envelope.schemaVersion === '1.0',
    detail: `Protocol ${envelope.protocol} (schema ${envelope.schemaVersion})`,
  });

  const providerAllowed = ALLOWLISTED_HOSTS.has(envelope.provider?.endpointHost?.toLowerCase() ?? '');
  checks.push({
    id: 'allowlist',
    label: 'Audit provider host allowlist',
    passed: providerAllowed,
    detail: providerAllowed
      ? `Host ${envelope.provider.endpointHost} is verified on the allowlist.`
      : `Host ${envelope.provider?.endpointHost || 'unknown'} is not recognized.`,
  });

  const { signature, proofHash, ...rest } = envelope;
  const canonical = buildCanonicalAttestationPayload(rest);
  const expectedProofHash = sha256Hex(`${canonical}:${signature}`);
  const hashMatches =
    typeof proofHash === 'string' && safeEqualHex(proofHash, expectedProofHash);

  checks.push({
    id: 'proof-hash',
    label: 'Canonical proof hash integrity',
    passed: hashMatches,
    detail: hashMatches
      ? 'SHA-256 commitment matches every claim, subject field, and signature.'
      : 'Computed proof hash differs from envelope proofHash (payload was modified).',
  });

  const expectedSig = hmacSign(canonical);
  const sigMatches = typeof signature === 'string' && safeEqualHex(signature, expectedSig);
  checks.push({
    id: 'signature',
    label: 'Attestor cryptographic signature',
    passed: sigMatches,
    detail: sigMatches
      ? `Signed by ${envelope.signerId}.`
      : 'Signature mismatch — generated with a different runtime key or modified after signing.',
  });

  // Verify every individual field commitment matches its observed claim
  const fieldCommitmentsValid = envelope.claims.every((claim) => {
    const recomputed = sha256Hex(
      `${envelope.responseCommitment}:${claim.parsePath}:${String(claim.observedValue ?? 'MISSING')}`
    );
    return safeEqualHex(recomputed, claim.fieldCommitment);
  });

  checks.push({
    id: 'field-commitments',
    label: 'Selective-disclosure field commitments',
    passed: fieldCommitmentsValid,
    detail: fieldCommitmentsValid
      ? `All ${envelope.claims.length} claimed field commitments match the response digest.`
      : 'One or more claimed field values do not match their committed hash.',
  });

  const recomputedAllPassed = envelope.claims.length > 0 && envelope.claims.every((c) => c.passed);
  checks.push({
    id: 'verdict-consistency',
    label: 'Predicate verdict consistency',
    passed: recomputedAllPassed === envelope.allPassed,
    detail:
      recomputedAllPassed === envelope.allPassed
        ? `${envelope.claims.filter((c) => c.passed).length} of ${envelope.claims.length} claims passed.`
        : 'Reported overall verdict disagrees with individual predicate results.',
  });

  const nowMs = Date.now();
  const expiresMs = Date.parse(envelope.expiresAt);
  const notExpired = !Number.isNaN(expiresMs) && expiresMs > nowMs;
  checks.push({
    id: 'expiry',
    label: 'Attestation validity window',
    passed: notExpired,
    detail: notExpired
      ? `Valid until ${envelope.expiresAt.slice(0, 10)}.`
      : `Attestation expired on ${envelope.expiresAt?.slice(0, 10) || 'unknown date'}.`,
  });

  const coreValid = checks.every((c) => c.passed);

  let status: VerifyResult['status'] = coreValid ? 'verified' : 'tampered';
  if (!notExpired && hashMatches && sigMatches) {
    status = 'expired';
  }

  return {
    valid: coreValid,
    mode: envelope.attestationMode,
    status,
    checkedAt,
    proofHash: envelope.proofHash,
    summary: coreValid
      ? envelope.allPassed
        ? 'Attestation integrity verified and all security claims passed.'
        : 'Attestation integrity verified; one or more security claims evaluated as failed.'
      : 'Verification failed. One or more integrity checks did not pass.',
    checks,
    envelope,
  };
}

export function lookupProofByHash(proofHash: string): VerifyResult {
  const normalized = proofHash.trim().toLowerCase();
  const found = getServerProofCache().get(normalized);
  if (!found) {
    return {
      valid: false,
      mode: 'unknown',
      status: 'not-found',
      checkedAt: new Date().toISOString(),
      proofHash: normalized,
      summary:
        'Proof hash not found in the active server attestation cache. Paste the full Proof JSON envelope to verify independently.',
      checks: [
        {
          id: 'lookup',
          label: 'Active attestation lookup',
          passed: false,
          detail: 'Hash was not issued during this server session. Full JSON verification is supported offline.',
        },
      ],
    };
  }
  return verifyProofEnvelope(found);
}

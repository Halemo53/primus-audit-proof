import type { OnChainRecord, SignedAttestationEnvelope, StoredAuditProof } from './types';

const STORAGE_KEY = 'primus_audit_proofs_v1';

export function loadStoredProofs(): StoredAuditProof[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as StoredAuditProof[];
  } catch {
    return [];
  }
}

export function saveStoredProof(envelope: SignedAttestationEnvelope, onChain?: OnChainRecord): StoredAuditProof {
  const existing = loadStoredProofs();
  const record: StoredAuditProof = {
    id: envelope.attestationId,
    savedAt: new Date().toISOString(),
    envelope,
    onChain,
  };
  const next = [record, ...existing.filter((item) => item.envelope.proofHash !== envelope.proofHash)];
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 50)));
  }
  return record;
}

export function attachOnChainRecord(proofHash: string, onChain: OnChainRecord): StoredAuditProof[] {
  const existing = loadStoredProofs();
  const next = existing.map((item) =>
    item.envelope.proofHash.toLowerCase() === proofHash.toLowerCase()
      ? { ...item, onChain }
      : item
  );
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function deleteStoredProof(proofHash: string): StoredAuditProof[] {
  const existing = loadStoredProofs();
  const next = existing.filter(
    (item) => item.envelope.proofHash.toLowerCase() !== proofHash.toLowerCase()
  );
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function encodeProofForShareUrl(envelope: SignedAttestationEnvelope): string {
  const json = JSON.stringify(envelope);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeProofFromShareUrl(encoded: string): SignedAttestationEnvelope | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as SignedAttestationEnvelope;
  } catch {
    return null;
  }
}

export function truncateHash(value: string, head = 10, tail = 8): string {
  if (!value || value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

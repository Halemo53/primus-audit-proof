import type { OnChainRecord, SignedAttestationEnvelope, SupportedChainId } from './types';
import { getChainById } from './providers';

interface EthereumProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export function isMockChainEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MOCK_CHAIN !== 'false';
}

function deterministicHex(seed: string, length: number): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  let out = '';
  let state = (h1 >>> 0) ^ (h2 >>> 0);
  while (out.length < length) {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    out += ((state ^ (state >>> 16)) >>> 0).toString(16).padStart(8, '0');
  }
  return '0x' + out.slice(0, length);
}

/**
 * Records an audit proof hash either via EIP-1193 MetaMask wallet (when MOCK_CHAIN=false
 * and a deployed AuditProofRegistry.sol address is configured) or via deterministic mock mode.
 */
export async function recordProofOnChain(
  envelope: SignedAttestationEnvelope,
  targetChainId: SupportedChainId
): Promise<OnChainRecord> {
  const chain = getChainById(targetChainId) ?? getChainById('base-sepolia')!;
  const mockMode = isMockChainEnabled() || !chain.registryAddress;

  if (mockMode) {
    // Brief realistic confirmation delay
    await new Promise((resolve) => setTimeout(resolve, 650));
    const txHash = deterministicHex(`${envelope.proofHash}:${chain.id}:tx`, 64);
    const registryAddr = chain.registryAddress || deterministicHex(`registry:${chain.id}`, 40);
    return {
      chainId: chain.id,
      chainName: chain.name,
      contractAddress: registryAddr,
      txHash,
      blockNumber: chain.id === 'bsc-testnet' ? 46918204 : 21849312,
      recordedAt: new Date().toISOString(),
      mode: 'mock',
      explorerUrl: `${chain.explorerUrl}/tx/${txHash}`,
    };
  }

  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('No EIP-1193 wallet detected. Install MetaMask or use Demo Chain Mode.');
  }

  const accounts = (await window.ethereum.request({
    method: 'eth_requestAccounts',
  })) as string[];

  if (!accounts || accounts.length === 0) {
    throw new Error('Wallet connection rejected.');
  }

  await window.ethereum.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: chain.hexChainId }],
  });

  // Encode calldata selector for recordProof(bytes32,address,string,string,address,bool)
  const proofHashClean = envelope.proofHash.replace(/^0x/, '').padEnd(64, '0').slice(0, 64);
  const subjectAddrClean = envelope.subject.contractAddress
    .replace(/^0x/, '')
    .toLowerCase()
    .padStart(64, '0');
  const dataPayload = `0x5a7e3c1b${proofHashClean}${subjectAddrClean}`;

  const txHash = (await window.ethereum.request({
    method: 'eth_sendTransaction',
    params: [
      {
        from: accounts[0],
        to: chain.registryAddress,
        data: dataPayload,
      },
    ],
  })) as string;

  return {
    chainId: chain.id,
    chainName: chain.name,
    contractAddress: chain.registryAddress!,
    txHash,
    blockNumber: 0,
    recordedAt: new Date().toISOString(),
    mode: 'live',
    explorerUrl: `${chain.explorerUrl}/tx/${txHash}`,
  };
}

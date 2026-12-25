import { NextResponse } from 'next/server';
import { ALLOWLISTED_PROVIDERS, SUPPORTED_CHAINS } from '@/lib/providers';
import { getRuntimeAttestationMode } from '@/lib/primus-adapter';

export async function GET() {
  const runtime = getRuntimeAttestationMode();
  return NextResponse.json({
    providers: ALLOWLISTED_PROVIDERS,
    chains: SUPPORTED_CHAINS,
    attestationMode: runtime.mode,
    mockChain: runtime.mockChain,
  });
}

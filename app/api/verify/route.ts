import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { lookupProofByHash, verifyProofEnvelope } from '@/lib/primus-adapter';
import type { SignedAttestationEnvelope } from '@/lib/types';

const verifySchema = z.object({
  proofJson: z.string().optional(),
  envelope: z.record(z.string(), z.unknown()).optional(),
  proofHash: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Provide a proof JSON envelope or a 0x proof hash.' },
        { status: 400 }
      );
    }

    const { proofJson, envelope, proofHash } = parsed.data;

    if (proofJson && proofJson.trim().length > 0) {
      let decoded: unknown;
      try {
        decoded = JSON.parse(proofJson);
      } catch {
        return NextResponse.json(
          {
            valid: false,
            mode: 'unknown',
            status: 'invalid-format',
            checkedAt: new Date().toISOString(),
            summary: 'Malformed JSON. Paste the complete signed proof certificate JSON.',
            checks: [
              {
                id: 'json-parse',
                label: 'JSON syntax validation',
                passed: false,
                detail: 'Input could not be parsed as valid JSON.',
              },
            ],
          },
          { status: 200 }
        );
      }
      const result = verifyProofEnvelope(decoded as SignedAttestationEnvelope);
      return NextResponse.json(result, { status: 200 });
    }

    if (envelope) {
      const result = verifyProofEnvelope(envelope as unknown as SignedAttestationEnvelope);
      return NextResponse.json(result, { status: 200 });
    }

    if (proofHash && proofHash.trim().length > 0) {
      const result = lookupProofByHash(proofHash);
      return NextResponse.json(result, { status: 200 });
    }

    return NextResponse.json(
      { error: 'Provide either proofJson, envelope, or proofHash.' },
      { status: 400 }
    );
  } catch {
    return NextResponse.json({ error: 'Verification request failed.' }, { status: 500 });
  }
}

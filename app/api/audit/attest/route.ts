import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAuditAttestation } from '@/lib/primus-adapter';
import { isSafeJsonPath } from '@/lib/jsonpath';

const predicateSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(120),
  parsePath: z.string().refine(isSafeJsonPath, 'Invalid JSONPath expression. Use dot notation like $.audit.status'),
  operator: z.enum(['eq', 'neq', 'lte', 'gte', 'exists']),
  expectedValue: z.string().max(128),
});

const attestSchema = z.object({
  projectName: z.string().min(2).max(80),
  contractName: z.string().min(2).max(80),
  contractAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Contract address must be a valid 20-byte EVM hex address.'),
  chainId: z.enum(['ethereum', 'base', 'base-sepolia', 'bsc', 'bsc-testnet', 'arbitrum']),
  commitHash: z.string().min(4).max(64),
  versionTag: z.string().max(32).optional(),
  providerId: z.string().min(2).max(64),
  apiToken: z.string().max(256).optional(),
  recipientAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Recipient address must be a valid EVM hex address.')
    .optional()
    .or(z.literal('')),
  scenario: z.enum(['clean-pass', 'has-high', 'commit-mismatch']).optional(),
  predicates: z.array(predicateSchema).min(1).max(10),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = attestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Never log or return apiToken; pass strictly to the server-side adapter.
    const envelope = await createAuditAttestation({
      projectName: data.projectName,
      contractName: data.contractName,
      contractAddress: data.contractAddress,
      chainId: data.chainId,
      commitHash: data.commitHash,
      versionTag: data.versionTag || undefined,
      providerId: data.providerId,
      apiToken: data.apiToken || undefined,
      recipientAddress: data.recipientAddress || undefined,
      scenario: data.scenario ?? 'clean-pass',
      predicates: data.predicates,
    });

    return NextResponse.json({ envelope }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate attestation.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

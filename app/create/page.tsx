import { CreateProofForm } from '@/components/CreateProofForm';

export default function CreateProofPage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      <header className="space-y-2.5 max-w-2xl border-b border-rule pb-8">
        <p className="text-xs font-medium text-ink-muted">Attestation Builder</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Create Audit Proof
        </h1>
        <p className="text-base text-ink-secondary leading-relaxed">
          Query an allowlisted audit provider API, evaluate only your chosen claims server-side,
          and issue a shareable Primus zkTLS proof certificate with confidential report sections
          redacted.
        </p>
      </header>

      <CreateProofForm />
    </div>
  );
}

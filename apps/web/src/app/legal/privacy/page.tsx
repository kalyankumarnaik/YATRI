import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6"
      >
        <h1 className="font-display text-3xl font-bold">Privacy &amp; Data Retention Policy</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          YATRI collects only location, identity, and trip data strictly required to fulfill
          requested rides, safety sharing, and regulatory invoicing. Location telemetry is subject
          to configurable retention windows, and users may export or request account deletion from
          their profile settings.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

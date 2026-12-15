import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6"
      >
        <h1 className="font-display text-3xl font-bold">Terms of Service &amp; Fare Policy</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Locked fares issued via YATRI FareLock remain valid for their quoted expiry window unless
          the passenger alters the destination, adds stops, or exceeds included pickup waiting time.
          Cancellation fees are disclosed prior to confirmation. Simulated sandbox payments and
          simulated safety dispatches are clearly labeled in non-production environments.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

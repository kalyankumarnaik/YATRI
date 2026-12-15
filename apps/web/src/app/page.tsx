import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { HeroRideEstimator } from '@/components/landing/HeroRideEstimator';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <HeroRideEstimator />
      </main>
      <SiteFooter />
    </div>
  );
}

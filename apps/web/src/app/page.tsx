import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { HeroRideEstimator } from '@/components/landing/HeroRideEstimator';
import { HowItWorksAndBenefits } from '@/components/landing/HowItWorksAndBenefits';
import { SafetyGreenCities } from '@/components/landing/SafetyGreenCities';
import { CampusCaptainPlansFaq } from '@/components/landing/CampusCaptainPlansFaq';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <HeroRideEstimator />
        <HowItWorksAndBenefits />
        <SafetyGreenCities />
        <CampusCaptainPlansFaq />
      </main>
      <SiteFooter />
    </div>
  );
}

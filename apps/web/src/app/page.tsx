import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function HomePagePlaceholder() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1 px-4 py-16 text-center">
        <h1 className="font-display text-4xl font-bold">YATRI — Your Journey, Our Priority.</h1>
      </main>
      <SiteFooter />
    </div>
  );
}

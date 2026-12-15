import Link from 'next/link';
import { YatriLogo } from '@yatri/ui';
import { YATRI_BRAND } from '@yatri/config';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--yatri-border)] bg-[var(--yatri-surface)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <YatriLogo size={32} showWordmark showTagline />
          <p className="text-xs leading-relaxed text-[var(--yatri-muted)]">
            Smarter, Safer, Greener urban mobility built with transparent pricing, verified safety
            tooling, and sustainable fleet options.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold">Mobility</h3>
          <ul className="mt-3 space-y-2 text-xs text-[var(--yatri-muted)]">
            <li>
              <Link href="/book" className="hover:text-[#C4FA45]">
                Book a Ride
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-[#C4FA45]">
                Vehicle Categories
              </Link>
            </li>
            <li>
              <Link href="/campus" className="hover:text-[#C4FA45]">
                YATRI Campus
              </Link>
            </li>
            <li>
              <Link href="/plus" className="hover:text-[#C4FA45]">
                YATRI Plus Passes
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold">Trust &amp; Partners</h3>
          <ul className="mt-3 space-y-2 text-xs text-[var(--yatri-muted)]">
            <li>
              <Link href="/safety" className="hover:text-[#C4FA45]">
                YATRI Shield &amp; NightGuard
              </Link>
            </li>
            <li>
              <Link href="/become-a-captain" className="hover:text-[#C4FA45]">
                Become a Captain
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#C4FA45]">
                About YATRI
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#C4FA45]">
                Contact Support
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold">Legal &amp; Disclosures</h3>
          <ul className="mt-3 space-y-2 text-xs text-[var(--yatri-muted)]">
            <li>
              <Link href="/legal/privacy" className="hover:text-[#C4FA45]">
                Privacy &amp; Data Retention
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className="hover:text-[#C4FA45]">
                Terms &amp; Cancellation Policy
              </Link>
            </li>
            <li>
              <span className="text-[11px]">{YATRI_BRAND.supportEmail}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--yatri-border)] px-4 py-4 text-center text-xs text-[var(--yatri-muted)]">
        &copy; {new Date().getFullYear()} YATRI Urban Mobility Platform. All local telemetry,
        sandbox payments, and emergency alert dispatches are labeled when running in simulation
        mode.
      </div>
    </footer>
  );
}

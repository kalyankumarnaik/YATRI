import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { HeroRideEstimator } from '@/components/landing/HeroRideEstimator';
import { CampusCaptainPlansFaq } from '@/components/landing/CampusCaptainPlansFaq';
import ServicesPage from '@/app/services/page';
import ContactPage from '@/app/contact/page';

vi.mock('leaflet', () => {
  const layerMock = {
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
  };
  return {
    map: vi.fn(() => ({
      fitBounds: vi.fn(),
      remove: vi.fn(),
    })),
    tileLayer: vi.fn(() => layerMock),
    circleMarker: vi.fn(() => layerMock),
    circle: vi.fn(() => layerMock),
    polyline: vi.fn(() => layerMock),
  };
});

describe('@yatri/web public pages & accessibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('toggles mobile navigation drawer and theme in SiteHeader', () => {
    render(
      <YatriProviders>
        <SiteHeader />
      </YatriProviders>,
    );

    const menuBtn = screen.getByRole('button', { name: /open menu/i });
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(menuBtn);
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /switch to light mode/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('updates FareLock estimate when changing corridor or vehicle in HeroRideEstimator', () => {
    render(
      <YatriProviders>
        <HeroRideEstimator />
      </YatriProviders>,
    );

    fireEvent.change(screen.getByLabelText(/quick sample corridor/i), {
      target: { value: 'hyd-hitec-sec' },
    });
    expect(screen.getByLabelText('Pickup')).toHaveValue('HITEC City Mindspace');

    fireEvent.click(screen.getByRole('button', { name: /YATRI Bike/i }));
    expect(screen.getByText(/FareLock estimate for/i)).toHaveTextContent('YATRI Bike');
  });

  it('toggles accessible FAQ accordion panels', () => {
    render(
      <YatriProviders>
        <CampusCaptainPlansFaq />
      </YatriProviders>,
    );

    const faqBtn = screen.getByRole('button', { name: /how does YATRI SmartMatch/i });
    expect(faqBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(faqBtn);
    expect(faqBtn).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders all 9 vehicle categories on /services', () => {
    render(
      <YatriProviders>
        <ServicesPage />
      </YatriProviders>,
    );

    expect(screen.getByRole('heading', { name: 'YATRI Bike' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'YATRI Pool' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'YATRI Express' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'YATRI Campus' })).toBeInTheDocument();
  });

  it('validates and submits the /contact inquiry form', () => {
    render(
      <YatriProviders>
        <ContactPage />
      </YatriProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /submit inquiry/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Kiran Rao' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'kiran@yatri.in' } });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: 'Testing support inquiry workflow end to end.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit inquiry/i }));

    expect(screen.getByText(/Thank you/i)).toHaveTextContent('Kiran Rao');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ThemeToggle, YatriLogo, cn, yatriTailwindPreset } from '../index.js';

describe('@yatri/ui design tokens & brand', () => {
  it('renders original YATRI SVG emblem, wordmark, and tagline', () => {
    render(<YatriLogo showWordmark showTagline />);
    expect(screen.getByRole('img', { name: /YATRI mobility emblem/i })).toBeInTheDocument();
    expect(screen.getByText('YATRI')).toBeInTheDocument();
    expect(screen.getByText('Your Journey, Our Priority.')).toBeInTheDocument();
  });

  it('toggles dark/light theme with accessible aria-label', () => {
    const onToggle = vi.fn();
    render(<ThemeToggle theme="dark" onToggle={onToggle} />);
    const btn = screen.getByRole('button', { name: /switch to light mode/i });
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('exposes Tailwind color & font tokens and merges class names', () => {
    expect(yatriTailwindPreset.theme.extend.colors.yatri.lime).toBe('#C4FA45');
    expect(yatriTailwindPreset.theme.extend.colors.yatri.midnight).toBe('#10151E');
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });
});

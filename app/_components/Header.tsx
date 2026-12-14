import type { ReactNode } from 'react';
import { BrandMark } from './PixelIcons';
import ThemeToggle from './ThemeToggle';

export default function Header({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Lewati ke konten</a>
      <header className="site-header">
        <div className="shell header-row">
          <a className="brand" href="/">
            <BrandMark />
            <span className="brand-name">Periksa CV</span>
          </a>
          <div className="header-controls">
            {children}
            <ThemeToggle />
          </div>
        </div>
      </header>
    </>
  );
}

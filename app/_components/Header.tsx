import type { ReactNode } from 'react';

export default function Header({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Lewati ke konten</a>
      <header className="site-header">
        <div className="shell header-row">
          <a className="brand" href="/"><span className="brand-mark" aria-hidden="true" />Periksa CV</a>
          {children}
        </div>
      </header>
    </>
  );
}

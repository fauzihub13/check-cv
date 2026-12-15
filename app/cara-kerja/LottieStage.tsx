'use client';

import { useEffect, useRef, useState } from 'react';
import { getStageLottieData, type StageId } from './lottieAnimations';

type LottieAnimation = {
  play: () => void;
  pause: () => void;
  goToAndPlay: (value: number, isFrame?: boolean) => void;
  goToAndStop: (value: number, isFrame?: boolean) => void;
  destroy: () => void;
};

type LottieStageProps = {
  stage: StageId;
  code: string;
  title: string;
  caption: string;
  globalPaused: boolean;
  stillFrame?: number;
};

export default function LottieStage({
  stage,
  code,
  title,
  caption,
  globalPaused,
  stillFrame = 92,
}: LottieStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<LottieAnimation | null>(null);
  const [dark, setDark] = useState(false);
  const [localPaused, setLocalPaused] = useState(false);
  const paused = globalPaused || localPaused;

  useEffect(() => {
    const syncTheme = () => setDark(document.documentElement.dataset.theme === 'dark');
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    let cancelled = false;

    void import('lottie-web/build/player/lottie_light').then((mod) => {
      if (cancelled || !hostRef.current) return;
      const lottie = mod.default ?? mod;
      hostRef.current.innerHTML = '';
      const instance = lottie.loadAnimation({
        container: hostRef.current,
        renderer: 'svg',
        loop: true,
        autoplay: !paused,
        animationData: getStageLottieData(stage, dark),
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
        },
      }) as LottieAnimation;
      if (paused) {
        instance.goToAndStop(stillFrame, true);
      }
      animRef.current = instance;
    });

    return () => {
      cancelled = true;
      animRef.current?.destroy();
      animRef.current = null;
    };
  }, [stage, dark]);

  useEffect(() => {
    const anim = animRef.current;
    if (!anim) return;
    if (paused) {
      anim.pause();
    } else {
      anim.play();
    }
  }, [paused]);

  function handleReplay() {
    setLocalPaused(false);
    animRef.current?.goToAndPlay(0, true);
  }

  return (
    <figure className="panel lottie-card frame-ticks">
      <div className="runtime-bar">
        <span className="runtime-state">
          <span className={paused ? 'px-dot paused' : 'px-dot'} />
          <span>{code}</span>
        </span>
        <span className="runtime-tags">
          <span>LOTTIE 2D</span>
          <span>{paused ? 'JEDA' : '60 FPS'}</span>
        </span>
      </div>
      <div
        className="lottie-viewport"
        ref={hostRef}
        role="img"
        aria-label={'Ilustrasi animasi 2D: ' + title}
      />
      <figcaption className="lottie-footer">
        <span className="lottie-caption">{caption}</span>
        <div className="lottie-controls">
          <button
            type="button"
            className="lottie-btn"
            aria-pressed={localPaused}
            onClick={() => setLocalPaused(prev => !prev)}
          >
            {paused ? 'Putar' : 'Jeda'}
          </button>
          <button type="button" className="lottie-btn" onClick={handleReplay}>
            Ulang
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

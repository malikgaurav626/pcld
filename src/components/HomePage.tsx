import { useState, useEffect, useCallback } from 'react';

const BOOT_LINES = [
  { text: 'SYSTEM BOOT', status: 'OK', isActive: false },
  { text: 'GPU SHADER CORE', status: 'OK', isActive: false },
  { text: 'PARTICLE ENGINE v2.0', status: 'OK', isActive: false },
  { text: 'MEMORY BUFFER ALLOCATED', status: 'OK', isActive: false },
  { text: 'RENDER PIPELINE', status: 'ACTIVE', isActive: true },
];

const LINE_DELAY = 400;
const TITLE_DELAY = BOOT_LINES.length * LINE_DELAY + 350;
const BUTTON_DELAY = TITLE_DELAY + 550;

type HomePageProps = {
  onEnter: () => void;
  theme: string;
};

export function HomePage({ onEnter, theme }: HomePageProps) {
  const [visibleLines, setVisibleLines] = useState(0);
  const [showTitle, setShowTitle] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const [skipped, setSkipped] = useState(false);

  const skip = useCallback(() => {
    if (showButton) return;
    setSkipped(true);
    setVisibleLines(BOOT_LINES.length);
    setShowTitle(true);
    setShowButton(true);
  }, [showButton]);

  useEffect(() => {
    if (skipped) return;

    const timers: number[] = [];

    BOOT_LINES.forEach((_, i) => {
      timers.push(
        window.setTimeout(() => setVisibleLines(i + 1), (i + 1) * LINE_DELAY),
      );
    });

    timers.push(window.setTimeout(() => setShowTitle(true), TITLE_DELAY));
    timers.push(window.setTimeout(() => setShowButton(true), BUTTON_DELAY));

    return () => timers.forEach(clearTimeout);
  }, [skipped]);

  return (
    <div className={`home-screen scanlines crt-vignette theme-${theme}`} onClick={skip}>
      {/* Corner decorations */}
      <div className="home-corner-deco home-corner-deco--tl" />
      <div className="home-corner-deco home-corner-deco--tr" />
      <div className="home-corner-deco home-corner-deco--bl" />
      <div className="home-corner-deco home-corner-deco--br" />

      {/* Boot sequence */}
      <div className="boot-sequence">
        {BOOT_LINES.map((line, i) =>
          i < visibleLines ? (
            <div key={i} className="boot-line">
              <span className="boot-text">&gt; {line.text}</span>
              <span className="boot-dots" />
              <span
                className={`boot-status ${line.isActive ? 'boot-status--active' : ''}`}
              >
                {line.status}
              </span>
            </div>
          ) : null,
        )}
      </div>

      {/* Title */}
      {showTitle && (
        <div className="home-title-block">
          <div className="home-divider" />
          <h1 className="home-title">PCLD</h1>
          <p className="home-subtitle">Particle Cloud Processor</p>
          <div className="home-divider" />
          <p className="home-build">BUILD 2.0.1 // LAB_TECH ©2086</p>
        </div>
      )}

      {/* Enter button */}
      {showButton && (
        <button
          className="home-enter-btn"
          onClick={(e) => {
            e.stopPropagation();
            onEnter();
          }}
        >
          [ INITIALIZE SYSTEM ]
        </button>
      )}

      {/* Skip hint */}
      {!showButton && visibleLines > 0 && (
        <p className="home-skip-hint">CLICK TO SKIP</p>
      )}
    </div>
  );
}

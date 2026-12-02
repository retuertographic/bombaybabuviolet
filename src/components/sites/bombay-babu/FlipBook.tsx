"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface Page {
  src: string;
  title: string;
}

/**
 * Replacement for the Real3D Flipbook shortcode: cover alone, then two-page
 * spreads on wide screens (single pages on narrow ones), arrow/keyboard/swipe
 * navigation and a fullscreen toggle.
 */
export function FlipBook({ pages }: { pages: Page[] }) {
  const [index, setIndex] = useState(0);
  const [wide, setWide] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Spreads: [0], [1,2], [3,4]... on wide screens; one page per view otherwise.
  const views = useMemo<number[][]>(() => {
    if (!wide) return pages.map((_, i) => [i]);
    const spreads: number[][] = [[0]];
    for (let i = 1; i < pages.length; i += 2) spreads.push(pages[i + 1] ? [i, i + 1] : [i]);
    return spreads;
  }, [wide, pages]);
  const viewIndex = Math.max(0, views.findIndex((v) => v.includes(index)));
  const current = views[viewIndex] ?? [0];

  const go = useCallback(
    (delta: number) => {
      const next = views[Math.min(views.length - 1, Math.max(0, viewIndex + delta))];
      if (next) setIndex(next[0]);
    },
    [views, viewIndex],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!rootRef.current?.matches(":hover") && document.fullscreenElement !== rootRef.current) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen();
  };

  return (
    <div
      ref={rootRef}
      className="bb-flipbook"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="bb-flipbook__stage">
        <button type="button" className="bb-flipbook__arrow bb-flipbook__arrow--prev" onClick={() => go(-1)} disabled={viewIndex === 0} aria-label="Previous page">
          <i className="fas fa-chevron-left" />
        </button>
        <div className="bb-flipbook__spread">
          {current.map((i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={pages[i].src} src={pages[i].src} alt={pages[i].title} className="bb-flipbook__page" />
          ))}
        </div>
        <button type="button" className="bb-flipbook__arrow bb-flipbook__arrow--next" onClick={() => go(1)} disabled={viewIndex === views.length - 1} aria-label="Next page">
          <i className="fas fa-chevron-right" />
        </button>
      </div>
      <div className="bb-flipbook__bar">
        <button type="button" onClick={() => setIndex(0)} aria-label="First page">
          <i className="fas fa-step-backward" />
        </button>
        <button type="button" onClick={() => go(-1)} aria-label="Previous page">
          <i className="fas fa-chevron-left" />
        </button>
        <span>
          {current.map((i) => i + 1).join("-")} / {pages.length}
        </span>
        <button type="button" onClick={() => go(1)} aria-label="Next page">
          <i className="fas fa-chevron-right" />
        </button>
        <button type="button" onClick={() => setIndex(pages.length - 1)} aria-label="Last page">
          <i className="fas fa-step-forward" />
        </button>
        <button type="button" onClick={fullscreen} aria-label="Fullscreen">
          <i className="fas fa-expand" />
        </button>
      </div>
      {/* Preload the neighbouring spread */}
      <div hidden>
        {(views[viewIndex + 1] ?? []).map((i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={pages[i].src} alt="" />
        ))}
      </div>
    </div>
  );
}

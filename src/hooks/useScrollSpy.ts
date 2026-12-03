"use client";
import { useState, useEffect } from 'react';

export function useScrollSpy(ids: string[]) {
  const [activeId, setActiveId] = useState<string>(ids[0]);
  // Callers pass a new array literal every render; key the effect on its contents instead.
  const key = ids.join('|');

  useEffect(() => {
    const sectionIds = key.split('|');
    let frame = 0;

    const update = () => {
      frame = 0;
      let currentActive = sectionIds[0];

      for (const id of sectionIds) {
        const element = document.getElementById(id);
        if (element) {
          const rect = element.getBoundingClientRect();
          // If the top of the section crosses the upper 40% of the screen, it becomes active.
          // This entirely bypasses GSAP's artificial scroll bar manipulation.
          if (rect.top <= window.innerHeight * 0.4) {
            currentActive = id;
          }
        }
      }

      setActiveId(currentActive);
    };

    // At most one layout read per animation frame, however many scroll events fire.
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    update(); // Trigger once on mount

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);

  return activeId;
}

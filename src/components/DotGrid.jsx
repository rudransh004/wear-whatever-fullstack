// @ts-nocheck
'use client';
import { useRef, useEffect, useCallback, useMemo } from 'react';
import { gsap } from 'gsap';
import { InertiaPlugin } from 'gsap/InertiaPlugin';

import './DotGrid.css';

gsap.registerPlugin(InertiaPlugin);

const throttle = (func, limit) => {
  let lastCall = 0;
  return function (...args) {
    const now = performance.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      func.apply(this, args);
    }
  };
};

function hexToRgb(hex) {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[1], 16),
    g: parseInt(m[2], 16),
    b: parseInt(m[3], 16)
  };
}

/*
 * Performance notes (same visuals/interaction as before):
 * - The canvas is viewport-sized and sticky inside the section (not the full section height),
 *   so it stays ~1 MP instead of 15+ MP. Dots live in section ("wrap") coordinates and are drawn
 *   translated by how far the canvas has scrolled within the section.
 * - Rendering is on demand: a frame is drawn only when the pointer moved, the user clicked or scrolled,
 *   the grid was rebuilt, or some dot is still animating. Idle = no work. Off-screen = loop stopped.
 * - Only rows near the visible band are drawn; resting dots are batched into one path/fill.
 * - Pointer/click physics only visit rows within the effect radius instead of every dot.
 */
const DotGrid = ({
  dotSize = 16,
  gap = 32,
  baseColor = '#5227FF',
  activeColor = '#5227FF',
  proximity = 150,
  speedTrigger = 100,
  shockRadius = 250,
  shockStrength = 5,
  maxSpeed = 5000,
  resistance = 750,
  returnDuration = 1.5,
  className = '',
  style = {}
}) => {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const dotsRef = useRef([]);
  const gridRef = useRef({ cols: 0, rows: 0, cell: 1, startX: 0, startY: 0, width: 0, height: 0, canvasH: 0 });
  const animatingRef = useRef(new Set()); // dots currently being tweened
  const dirtyRef = useRef(true);
  const kickRef = useRef(() => {}); // starts the render loop if it is idle
  const pointerRef = useRef({
    x: -1e6,
    y: -1e6,
    vx: 0,
    vy: 0,
    speed: 0,
    lastTime: 0,
    lastX: 0,
    lastY: 0
  });

  const baseRgb = useMemo(() => hexToRgb(baseColor), [baseColor]);
  const activeRgb = useMemo(() => hexToRgb(activeColor), [activeColor]);

  const circlePath = useMemo(() => {
    if (typeof window === 'undefined' || !window.Path2D) return null;
    const p = new window.Path2D();
    p.arc(0, 0, dotSize / 2, 0, Math.PI * 2);
    return p;
  }, [dotSize]);

  const requestDraw = useCallback(() => {
    dirtyRef.current = true;
    kickRef.current();
  }, []);

  const buildGrid = useCallback(() => {
    const wrap = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const width = wrap.clientWidth;
    const height = wrap.clientHeight;
    const canvasH = Math.max(1, Math.min(height, window.innerHeight));
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(canvasH * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${canvasH}px`;

    const cols = Math.floor((width + gap) / (dotSize + gap));
    const rows = Math.floor((height + gap) / (dotSize + gap));
    const cell = dotSize + gap;

    const gridW = cell * cols - gap;
    const gridH = cell * rows - gap;

    const extraX = width - gridW;
    const extraY = height - gridH;

    const startX = extraX / 2 + dotSize / 2;
    const startY = extraY / 2 + dotSize / 2;

    const dots = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cx = startX + x * cell;
        const cy = startY + y * cell;
        dots.push({ cx, cy, xOffset: 0, yOffset: 0, _inertiaApplied: false });
      }
    }
    dotsRef.current = dots;
    animatingRef.current.clear();
    gridRef.current = { cols, rows, cell, startX, startY, width, height, canvasH, dpr };
    requestDraw();
  }, [dotSize, gap, requestDraw]);

  // Render loop (on demand, only while the grid is on screen)
  useEffect(() => {
    if (!circlePath) return;
    const wrap = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let rafId = 0;
    let visible = false;
    let lastOffset = NaN;
    const proxSq = proximity * proximity;
    const baseStyle = baseColor;

    // One grid cell with a resting dot, used as a repeating pattern for all resting dots.
    let pattern = null;
    let patternKey = '';
    const getPattern = (ctx, g) => {
      const key = `${baseStyle}|${dotSize}|${g.cell}|${g.dpr}`;
      if (pattern && key === patternKey) return pattern;
      const tileSize = Math.max(1, Math.round(g.cell * g.dpr));
      const tile = document.createElement('canvas');
      tile.width = tileSize;
      tile.height = tileSize;
      const tctx = tile.getContext('2d');
      const s = tileSize / g.cell; // device px per css px in the tile
      tctx.scale(s, s);
      tctx.fillStyle = baseStyle;
      tctx.beginPath();
      tctx.arc(dotSize / 2, dotSize / 2, dotSize / 2, 0, Math.PI * 2);
      tctx.fill();
      pattern = ctx.createPattern(tile, 'repeat');
      patternKey = key;
      return pattern;
    };

    const draw = () => {
      rafId = 0;
      if (!visible) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // How far the sticky canvas currently sits below the top of the section
      const offset = canvas.getBoundingClientRect().top - wrap.getBoundingClientRect().top;
      const animating = animatingRef.current;

      if (dirtyRef.current || animating.size > 0 || offset !== lastOffset) {
        dirtyRef.current = false;
        lastOffset = offset;
        const g = gridRef.current;
        if (!g.rows || !g.cols) return;
        const dots = dotsRef.current;
        const { x: px, y: py } = pointerRef.current;
        const r = dotSize / 2;
        const viewTop = offset;
        const viewBottom = offset + g.canvasH;

        ctx.setTransform(g.dpr || 1, 0, 0, g.dpr || 1, 0, 0);
        ctx.clearRect(0, 0, g.width, g.canvasH);
        ctx.translate(0, -offset);

        // 1) Every resting dot in view, in a single fill via the repeating cell pattern.
        const gx0 = g.startX - r;
        const gy0 = g.startY - r;
        const gx1 = g.startX + (g.cols - 1) * g.cell + r;
        const gy1 = g.startY + (g.rows - 1) * g.cell + r;
        const y0 = Math.max(gy0, viewTop);
        const y1 = Math.min(gy1, viewBottom);
        if (y1 > y0) {
          const pat = getPattern(ctx, g);
          pat.setTransform(new DOMMatrix().translate(gx0, gy0).scale(g.cell / Math.round(g.cell * g.dpr)));
          ctx.fillStyle = pat;
          ctx.fillRect(gx0, y0, gx1 - gx0, y1 - y0);
        }

        // 2) Dots that differ from rest: moving (being pushed / springing back) or tinted near the pointer.
        const special = new Set(animating);
        const rowA = Math.max(0, Math.floor((py - proximity - g.startY) / g.cell));
        const rowB = Math.min(g.rows - 1, Math.ceil((py + proximity - g.startY) / g.cell));
        const colA = Math.max(0, Math.floor((px - proximity - g.startX) / g.cell));
        const colB = Math.min(g.cols - 1, Math.ceil((px + proximity - g.startX) / g.cell));
        for (let row = rowA; row <= rowB; row++) {
          for (let col = colA; col <= colB; col++) {
            const dot = dots[row * g.cols + col];
            if (!dot) continue;
            const dx = dot.cx - px;
            const dy = dot.cy - py;
            if (dx * dx + dy * dy <= proxSq) special.add(dot);
          }
        }

        if (special.size > 0) {
          // Erase their resting copies drawn by the pattern (cells never overlap: gap > 0)...
          for (const dot of special) {
            if (dot.cy + r < viewTop || dot.cy - r > viewBottom) continue;
            ctx.clearRect(dot.cx - r - 0.5, dot.cy - r - 0.5, dotSize + 1, dotSize + 1);
          }
          // ...then draw them where they actually are, with the pointer tint (same math as before).
          for (const dot of special) {
            const ox = dot.cx + dot.xOffset;
            const oy = dot.cy + dot.yOffset;
            if (oy + r < viewTop || oy - r > viewBottom) continue;
            const dx = dot.cx - px;
            const dy = dot.cy - py;
            const dsq = dx * dx + dy * dy;
            let style = baseStyle;
            if (dsq <= proxSq) {
              const t = 1 - Math.sqrt(dsq) / proximity;
              const rr = Math.round(baseRgb.r + (activeRgb.r - baseRgb.r) * t);
              const gg = Math.round(baseRgb.g + (activeRgb.g - baseRgb.g) * t);
              const bb = Math.round(baseRgb.b + (activeRgb.b - baseRgb.b) * t);
              style = `rgb(${rr},${gg},${bb})`;
            }
            ctx.fillStyle = style;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.fill(circlePath);
            ctx.restore();
          }
        }
      }

      // Keep going only while something is moving; otherwise go idle until the next kick.
      if (animatingRef.current.size > 0) rafId = requestAnimationFrame(draw);
    };

    const kick = () => {
      if (visible && !rafId) rafId = requestAnimationFrame(draw);
    };
    kickRef.current = kick;

    const onScroll = () => kick(); // canvas offset changes while scrolling through the section

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          dirtyRef.current = true;
          window.addEventListener('scroll', onScroll, { passive: true });
          kick();
        } else {
          window.removeEventListener('scroll', onScroll);
          if (rafId) cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '100px 0px' }
    );
    io.observe(wrap);

    dirtyRef.current = true;
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
      kickRef.current = () => {};
    };
  }, [proximity, baseColor, activeRgb, baseRgb, circlePath, dotSize]);

  useEffect(() => {
    buildGrid();
    let ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(buildGrid);
      wrapperRef.current && ro.observe(wrapperRef.current);
    }
    // Canvas height follows the viewport height, so also rebuild on window resize
    window.addEventListener('resize', buildGrid);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', buildGrid);
    };
  }, [buildGrid]);

  useEffect(() => {
    const animating = animatingRef.current;

    // Rows of dots whose rest position is within `radius` of (x, y)
    const forDotsNear = (x, y, radius, fn) => {
      const g = gridRef.current;
      const dots = dotsRef.current;
      if (!g.rows) return;
      const rowStart = Math.max(0, Math.floor((y - radius - g.startY) / g.cell));
      const rowEnd = Math.min(g.rows - 1, Math.ceil((y + radius - g.startY) / g.cell));
      const colStart = Math.max(0, Math.floor((x - radius - g.startX) / g.cell));
      const colEnd = Math.min(g.cols - 1, Math.ceil((x + radius - g.startX) / g.cell));
      for (let row = rowStart; row <= rowEnd; row++) {
        for (let col = colStart; col <= colEnd; col++) {
          const dot = dots[row * g.cols + col];
          if (dot) fn(dot);
        }
      }
    };

    const launch = (dot, pushX, pushY) => {
      dot._inertiaApplied = true;
      animating.add(dot);
      gsap.killTweensOf(dot);
      gsap.to(dot, {
        inertia: { xOffset: pushX, yOffset: pushY, resistance },
        onComplete: () => {
          gsap.to(dot, {
            xOffset: 0,
            yOffset: 0,
            duration: returnDuration,
            ease: 'elastic.out(1,0.75)',
            onComplete: () => {
              animating.delete(dot);
            }
          });
          dot._inertiaApplied = false;
        }
      });
    };

    const onMove = e => {
      const wrap = wrapperRef.current;
      if (!wrap) return;
      const now = performance.now();
      const pr = pointerRef.current;
      const dt = pr.lastTime ? now - pr.lastTime : 16;
      const dx = e.clientX - pr.lastX;
      const dy = e.clientY - pr.lastY;
      let vx = (dx / dt) * 1000;
      let vy = (dy / dt) * 1000;
      let speed = Math.hypot(vx, vy);
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        vx *= scale;
        vy *= scale;
        speed = maxSpeed;
      }
      pr.lastTime = now;
      pr.lastX = e.clientX;
      pr.lastY = e.clientY;
      pr.vx = vx;
      pr.vy = vy;
      pr.speed = speed;

      // Pointer in section coordinates (same space as the dots)
      const rect = wrap.getBoundingClientRect();
      pr.x = e.clientX - rect.left;
      pr.y = e.clientY - rect.top;

      if (speed > speedTrigger) {
        forDotsNear(pr.x, pr.y, proximity, dot => {
          const dist = Math.hypot(dot.cx - pr.x, dot.cy - pr.y);
          if (dist < proximity && !dot._inertiaApplied) {
            launch(dot, dot.cx - pr.x + vx * 0.005, dot.cy - pr.y + vy * 0.005);
          }
        });
      }
      requestDraw();
    };

    const onClick = e => {
      const wrap = wrapperRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      forDotsNear(cx, cy, shockRadius, dot => {
        const dist = Math.hypot(dot.cx - cx, dot.cy - cy);
        if (dist < shockRadius && !dot._inertiaApplied) {
          const falloff = Math.max(0, 1 - dist / shockRadius);
          launch(dot, (dot.cx - cx) * shockStrength * falloff, (dot.cy - cy) * shockStrength * falloff);
        }
      });
      requestDraw();
    };

    const throttledMove = throttle(onMove, 50);
    window.addEventListener('mousemove', throttledMove, { passive: true });
    window.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('mousemove', throttledMove);
      window.removeEventListener('click', onClick);
    };
  }, [maxSpeed, speedTrigger, proximity, resistance, returnDuration, shockRadius, shockStrength, requestDraw]);

  return (
    <section className={`dot-grid ${className}`} style={style}>
      <div ref={wrapperRef} className="dot-grid__wrap">
        <canvas ref={canvasRef} className="dot-grid__canvas" />
      </div>
    </section>
  );
};

export default DotGrid;

import { useEffect, useRef } from "react";

export type Direction = "green" | "amber" | "mono";

export function AmbientBits({ variant }: { variant: Direction }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const cellWidth = 24;
    const cellHeight = 28;
    const pointer = {
      targetX: -1000,
      targetY: -1000,
      x: -1000,
      y: -1000,
      active: false,
      strength: 0,
    };
    let width = 0;
    let height = 0;
    let columns = 0;
    let rows = 0;
    let animationFrame = 0;
    let lastFrame = performance.now();
    let hoveredCard: Element | null = null;
    let pulseStartedAt = -Infinity;
    let pulseRect: DOMRect | null = null;

    type CellState = {
      base: 0 | 1;
      current: 0 | 1;
      nextFlipAt: number;
    };

    type ProtectedRect = {
      left: number;
      right: number;
      top: number;
      bottom: number;
    };

    let cells: CellState[] = [];
    let protectedRects: ProtectedRect[] = [];

    const makeGrid = () => {
      columns = Math.ceil(width / cellWidth);
      rows = Math.ceil(height / cellHeight);
      cells = Array.from({ length: columns * rows }, (_, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        const base = ((column * 17 + row * 31 + column * row) % 2) as 0 | 1;
        return { base, current: base, nextFlipAt: 0 };
      });
    };

    const updateProtectedRects = () => {
      const selector = [
        ".site-header",
        ".hero-copy",
        ".machine-preview",
        ".section-intro",
        ".module-card",
        ".feature-chips",
        ".process-steps",
        ".site-footer",
        ".button",
      ].join(",");

      protectedRects = Array.from(document.querySelectorAll<HTMLElement>(selector))
        .map((element) => element.getBoundingClientRect())
        .filter((rect) => rect.bottom >= 0 && rect.top <= height)
        .map((rect) => ({
          left: rect.left - 12,
          right: rect.right + 12,
          top: rect.top - 12,
          bottom: rect.bottom + 12,
        }));
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      makeGrid();
      updateProtectedRects();
    };

    const isProtected = (x: number, y: number) => {
      return protectedRects.some(
        (rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
      );
    };

    const inPulseRect = (x: number, y: number) => {
      return (
        pulseRect &&
        x >= pulseRect.left &&
        x <= pulseRect.right &&
        y >= pulseRect.top &&
        y <= pulseRect.bottom
      );
    };

    const draw = (time: number) => {
      const delta = Math.min(50, time - lastFrame);
      lastFrame = time;
      const followEase = 1 - Math.exp(-delta / 150);
      const fadeEase = 1 - Math.exp(-delta / 240);
      const targetStrength = pointer.active && finePointer.matches ? 1 : 0;

      pointer.x += (pointer.targetX - pointer.x) * followEase;
      pointer.y += (pointer.targetY - pointer.y) * followEase;
      pointer.strength += (targetStrength - pointer.strength) * fadeEase;

      context.clearRect(0, 0, width, height);

      if (pointer.strength > 0.005) {
        const glow = context.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          180,
        );
        glow.addColorStop(0, `rgba(73, 137, 255, ${0.17 * pointer.strength})`);
        glow.addColorStop(1, "rgba(73, 137, 255, 0)");
        context.fillStyle = glow;
        context.globalAlpha = 1;
        context.fillRect(pointer.x - 180, pointer.y - 180, 360, 360);
      }

      const pulseProgress = (time - pulseStartedAt) / 650;
      const pulse =
        pulseProgress >= 0 && pulseProgress <= 1 ? Math.sin(pulseProgress * Math.PI) : 0;

      context.font = '500 12px "Space Mono", monospace';
      context.textAlign = "center";
      context.textBaseline = "middle";

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = row * columns + column;
          const cell = cells[index];
          const x = column * cellWidth + cellWidth / 2;
          const y = row * cellHeight + cellHeight / 2;
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          const rawProximity = Math.max(0, 1 - distance / 120) * pointer.strength;
          const proximity = rawProximity * rawProximity * (3 - 2 * rawProximity);
          const cardPulse = inPulseRect(x, y) ? pulse * 0.72 : 0;
          const emphasis = Math.max(proximity, cardPulse);

          if (!reducedMotion.matches && proximity > 0.18) {
            if (time >= cell.nextFlipAt) {
              cell.current = cell.current === 0 ? 1 : 0;
              cell.nextFlipAt = time + 80 + Math.random() * 70;
            }
          } else if (proximity < 0.04) {
            cell.current = cell.base;
          }

          const protectedArea = isProtected(x, y);
          const contentFade = protectedArea ? 0.1 + emphasis * 0.42 : 1;
          context.globalAlpha = (0.28 + emphasis * 0.72) * contentFade;

          const red = Math.round(97 + (138 - 97) * emphasis);
          const green = Math.round(116 + (180 - 116) * emphasis);
          const blue = Math.round(156 + (255 - 156) * emphasis);
          context.fillStyle = `rgb(${red}, ${green}, ${blue})`;

          if (!reducedMotion.matches && emphasis > 0.01) {
            const scale = 1 + emphasis * 0.15;
            context.save();
            context.translate(x, y);
            context.scale(scale, scale);
            context.fillText(String(cell.current), 0, 0);
            context.restore();
          } else {
            context.fillText(String(cell.current), x, y);
          }
        }
      }

      context.globalAlpha = 1;
    };

    const animate = (time: number) => {
      animationFrame = requestAnimationFrame(animate);
      draw(time);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === "touch") return;

      pointer.targetX = event.clientX;
      pointer.targetY = event.clientY;
      pointer.active = true;

      const nextCard = (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)
        ?.closest(".module-card") ?? null;

      if (nextCard !== hoveredCard) {
        hoveredCard = nextCard;
        if (nextCard) {
          pulseRect = nextCard.getBoundingClientRect();
          pulseStartedAt = performance.now();
        }
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
      hoveredCard = null;
    };

    resize();
    animationFrame = requestAnimationFrame(animate);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updateProtectedRects, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateProtectedRects);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className={`ambient ambient--${variant}`}
      style={{ opacity: 0.3 }}
      aria-hidden="true"
    />
  );
}

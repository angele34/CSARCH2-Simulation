import { useEffect, useRef } from "react";

export type Direction = "green" | "amber" | "mono";

const CELL_WIDTH = 24;
const CELL_HEIGHT = 28;
const POINTER_RADIUS = 120; // how far the cursor lights up the bits
const GLOW_RADIUS = 180; // matches .ambient-glow (360px box)
const SHIELD_MARGIN = 12; // extra dim padding around text blocks and cards
const PULSE_MS = 650;

// Elements whose area is dimmed so the bits never compete with real text.
const SHIELDED_SELECTOR = [
  ".site-header",
  ".hero-copy",
  ".machine-preview",
  ".section-intro",
  ".module-card",
  ".feature-chips",
  ".process-steps",
  ".site-footer",
  ".button",
  ".tool-panel",
  ".page .chip-row",
].join(",");

type Cell = {
  base: 0 | 1;
  current: 0 | 1;
  nextFlipAt: number;
};

/**
 * Background grid of 0s and 1s that reacts to the cursor.
 *
 * Performance notes: the grid is painted once, then only the cells near the
 * cursor (or inside a pulsing card) are repainted each frame. The cursor glow
 * is a plain CSS element moved with a transform, and the animation loop stops
 * completely when nothing is animating.
 */
export function AmbientBits({ variant }: { variant: Direction }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    if (!canvas || !glow) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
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
    let frameId = 0;
    let lastFrame = performance.now();
    let hoveredCard: Element | null = null;
    let pulseStartedAt = -Infinity;
    let pulseRect: DOMRect | null = null;
    let needsRepaint = true; // the whole grid must be redrawn (resize, scroll, fonts)

    let cells: Cell[] = [];
    let shielded = new Uint8Array(0); // 1 = cell sits behind text or a card
    let lit = new Set<number>(); // cells drawn with emphasis last frame

    const makeGrid = () => {
      columns = Math.ceil(width / CELL_WIDTH);
      rows = Math.ceil(height / CELL_HEIGHT);
      cells = Array.from({ length: columns * rows }, (_, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        const base = ((column * 17 + row * 31 + column * row) % 2) as 0 | 1;
        return { base, current: base, nextFlipAt: 0 };
      });
      shielded = new Uint8Array(columns * rows);
      lit = new Set();
    };

    // Marks every cell whose center falls inside a text block or card.
    const updateShielded = () => {
      shielded.fill(0);
      document.querySelectorAll<HTMLElement>(SHIELDED_SELECTOR).forEach((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > height) return;

        const firstColumn = Math.max(
          0,
          Math.ceil((rect.left - SHIELD_MARGIN - CELL_WIDTH / 2) / CELL_WIDTH),
        );
        const lastColumn = Math.min(
          columns - 1,
          Math.floor((rect.right + SHIELD_MARGIN - CELL_WIDTH / 2) / CELL_WIDTH),
        );
        const firstRow = Math.max(
          0,
          Math.ceil((rect.top - SHIELD_MARGIN - CELL_HEIGHT / 2) / CELL_HEIGHT),
        );
        const lastRow = Math.min(
          rows - 1,
          Math.floor((rect.bottom + SHIELD_MARGIN - CELL_HEIGHT / 2) / CELL_HEIGHT),
        );

        for (let row = firstRow; row <= lastRow; row += 1) {
          for (let column = firstColumn; column <= lastColumn; column += 1) {
            shielded[row * columns + column] = 1;
          }
        }
      });
    };

    // Draws one cell. `emphasis` is 0 (resting) to 1 (fully lit).
    const drawCell = (index: number, emphasis: number, clear = true) => {
      const column = index % columns;
      const row = (index - column) / columns;
      const left = column * CELL_WIDTH;
      const top = row * CELL_HEIGHT;

      if (clear) context.clearRect(left, top, CELL_WIDTH, CELL_HEIGHT);

      const fade = shielded[index] ? 0.1 + emphasis * 0.42 : 1;
      context.globalAlpha = (0.28 + emphasis * 0.72) * fade;
      context.fillStyle =
        emphasis > 0
          ? `rgb(${Math.round(97 + 41 * emphasis)}, ${Math.round(116 + 64 * emphasis)}, ${Math.round(156 + 99 * emphasis)})`
          : "rgb(97, 116, 156)";

      const text = cells[index].current === 1 ? "1" : "0";
      const x = left + CELL_WIDTH / 2;
      const y = top + CELL_HEIGHT / 2;

      if (!reducedMotion.matches && emphasis > 0.01) {
        const scale = 1 + emphasis * 0.15;
        context.save();
        context.translate(x, y);
        context.scale(scale, scale);
        context.fillText(text, 0, 0);
        context.restore();
      } else {
        context.fillText(text, x, y);
      }
    };

    const paintAll = () => {
      context.clearRect(0, 0, width, height);
      for (let index = 0; index < cells.length; index += 1) {
        drawCell(index, 0, false);
      }
      context.globalAlpha = 1;
    };

    // Adds every cell index inside a pixel rectangle to `target`.
    const addBox = (target: Set<number>, left: number, top: number, right: number, bottom: number) => {
      const firstColumn = Math.max(0, Math.floor(left / CELL_WIDTH));
      const lastColumn = Math.min(columns - 1, Math.floor(right / CELL_WIDTH));
      const firstRow = Math.max(0, Math.floor(top / CELL_HEIGHT));
      const lastRow = Math.min(rows - 1, Math.floor(bottom / CELL_HEIGHT));
      for (let row = firstRow; row <= lastRow; row += 1) {
        for (let column = firstColumn; column <= lastColumn; column += 1) {
          target.add(row * columns + column);
        }
      }
    };

    const applyCanvasSize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Resizing resets the 2D context, so the text style is set here.
      context.font = '500 12px "Space Mono", monospace';
      context.textAlign = "center";
      context.textBaseline = "middle";
    };

    const frame = (time: number) => {
      frameId = 0;
      const delta = Math.min(50, time - lastFrame);
      lastFrame = time;
      const followEase = 1 - Math.exp(-delta / 150);
      const fadeEase = 1 - Math.exp(-delta / 240);
      const targetStrength = pointer.active && finePointer.matches ? 1 : 0;

      pointer.x += (pointer.targetX - pointer.x) * followEase;
      pointer.y += (pointer.targetY - pointer.y) * followEase;
      pointer.strength += (targetStrength - pointer.strength) * fadeEase;

      if (needsRepaint) {
        updateShielded();
        paintAll();
        needsRepaint = false;
      }

      // The soft cursor glow is CSS only (transform + opacity), so it costs nothing to paint.
      const glowOn = pointer.strength > 0.005;
      glow.style.transform = `translate3d(${pointer.x - GLOW_RADIUS}px, ${pointer.y - GLOW_RADIUS}px, 0)`;
      glow.style.opacity = glowOn ? String(pointer.strength * 0.3) : "0";

      const pulseProgress = (time - pulseStartedAt) / PULSE_MS;
      const pulseActive = pulseProgress >= 0 && pulseProgress <= 1 && pulseRect !== null;
      const pulse = pulseActive ? Math.sin(pulseProgress * Math.PI) : 0;

      // Only cells that were lit, are near the cursor, or are inside the pulsing card can change.
      const candidates = new Set<number>(lit);
      if (glowOn) {
        addBox(
          candidates,
          pointer.x - POINTER_RADIUS,
          pointer.y - POINTER_RADIUS,
          pointer.x + POINTER_RADIUS,
          pointer.y + POINTER_RADIUS,
        );
      }
      if (pulseActive && pulseRect) {
        addBox(candidates, pulseRect.left, pulseRect.top, pulseRect.right, pulseRect.bottom);
      }

      const nextLit = new Set<number>();

      candidates.forEach((index) => {
        const cell = cells[index];
        const column = index % columns;
        const row = (index - column) / columns;
        const x = column * CELL_WIDTH + CELL_WIDTH / 2;
        const y = row * CELL_HEIGHT + CELL_HEIGHT / 2;

        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        const raw = Math.max(0, 1 - distance / POINTER_RADIUS) * pointer.strength;
        const proximity = raw * raw * (3 - 2 * raw);
        const insidePulse =
          pulseActive &&
          pulseRect !== null &&
          x >= pulseRect.left &&
          x <= pulseRect.right &&
          y >= pulseRect.top &&
          y <= pulseRect.bottom;
        const emphasis = Math.max(proximity, insidePulse ? pulse * 0.72 : 0);

        // Bits near the cursor keep flipping between 0 and 1; they settle back afterwards.
        if (!reducedMotion.matches && proximity > 0.18) {
          if (time >= cell.nextFlipAt) {
            cell.current = cell.current === 0 ? 1 : 0;
            cell.nextFlipAt = time + 80 + Math.random() * 70;
          }
        } else if (proximity < 0.04) {
          cell.current = cell.base;
        }

        if (emphasis > 0.003) {
          drawCell(index, emphasis);
          nextLit.add(index);
        } else if (lit.has(index)) {
          drawCell(index, 0); // back to its resting look
        }
      });

      context.globalAlpha = 1;
      lit = nextLit;

      // Keep looping only while something is still animating.
      if (glowOn || lit.size > 0 || pulseActive) schedule();
    };

    function schedule() {
      if (frameId === 0) frameId = requestAnimationFrame(frame);
    }

    const onResize = () => {
      applyCanvasSize();
      makeGrid();
      needsRepaint = true;
      schedule();
    };

    // Scrolling moves the text blocks, so the dimmed areas must be recomputed (once per frame).
    const onScroll = () => {
      needsRepaint = true;
      schedule();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === "touch") return;

      pointer.targetX = event.clientX;
      pointer.targetY = event.clientY;
      pointer.active = true;

      // event.target is already the element under the cursor, so no extra hit-testing is needed.
      const nextCard =
        event.target instanceof Element ? event.target.closest(".module-card") : null;

      if (nextCard !== hoveredCard) {
        hoveredCard = nextCard;
        if (nextCard) {
          pulseRect = nextCard.getBoundingClientRect();
          pulseStartedAt = performance.now();
        }
      }

      schedule();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      hoveredCard = null;
      schedule();
    };

    onResize();
    // Web fonts change text sizes, which moves the dimmed areas.
    void document.fonts?.ready.then(() => {
      needsRepaint = true;
      schedule();
    });

    // Results appearing or growing on the tool pages move the dimmed areas too.
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll);
    resizeObserver?.observe(document.body);

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [variant]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`ambient ambient--${variant}`}
        style={{ opacity: 0.3 }}
        aria-hidden="true"
      />
      <div ref={glowRef} className="ambient-glow" aria-hidden="true" />
    </>
  );
}

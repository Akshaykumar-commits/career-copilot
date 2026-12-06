"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

type Shape = "speech" | "document" | "bars" | "path" | "trend";
type Point = [number, number];

const pathPoints: Point[] = [[2, 11], [3, 10], [4, 9], [5, 9], [6, 10], [7, 11], [8, 11], [9, 10], [10, 9], [11, 8], [12, 7], [13, 7], [14, 6], [15, 5], [16, 4], [17, 4]];
const trendPoints: Point[] = [[2, 12], [3, 11], [4, 12], [5, 10], [6, 11], [7, 9], [8, 10], [9, 8], [10, 9], [11, 7], [12, 8], [13, 6], [14, 7], [15, 5], [16, 4], [17, 2]];
const checkpoints: Point[] = [[5, 9], [10, 9], [15, 5]];
const skillBars = [
  { label: "Problem solving", value: 44, top: 9, x: 2 },
  { label: "Communication", value: 58, top: 7, x: 5 },
  { label: "Testing", value: 70, top: 5, x: 8 },
  { label: "TypeScript", value: 83, top: 3, x: 11 },
  { label: "Accessibility", value: 94, top: 1, x: 14 },
];

function contains(shape: Shape, x: number, y: number) {
  if (shape === "speech") {
    const body = x >= 4 && x <= 15 && y >= 3 && y <= 10;
    const tail = (x === 4 && y === 11) || (x === 5 && y === 12) || (x === 6 && y === 11);
    return body || tail;
  }
  if (shape === "document") {
    const page = x >= 5 && x <= 14 && y >= 2 && y <= 13 && !(x >= 12 && y <= 4 && x + y > 16);
    const fold = (x === 12 && y === 2) || (x === 13 && y === 3) || (x === 14 && y === 4);
    return page || fold;
  }
  if (shape === "bars") return skillBars.some((bar) => x >= bar.x && x <= bar.x + 1 && y >= bar.top && y <= 13);
  return (shape === "path" ? pathPoints : trendPoints).some(([dotX, dotY]) => dotX === x && dotY === y);
}

export function DotMatrixVisual({ shape, serviceIndex }: { shape: Shape; serviceIndex: number }) {
  const patternId = `service-dots-${serviceIndex}-${useId().replace(/:/g, "")}`;
  const colors = ["a", "b", "c", "d"].map((shade) => `var(--s${serviceIndex}-${shade})`);
  const svgRef = useRef<SVGSVGElement>(null);
  const touchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchPinned = useRef(false);
  const [visible, setVisible] = useState(false);
  const [activeDots, setActiveDots] = useState<string[]>([]);
  const [activeTip, setActiveTip] = useState<number | null>(null);
  const [countProgress, setCountProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const field = svgRef.current?.parentElement;
    if (!field || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.18 });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || shape !== "bars") return;
    if (reducedMotion) {
      setCountProgress(100);
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(() => setCountProgress(Math.min(100, Math.round(((Date.now() - startedAt) / 1500) * 100))), 30);
    return () => clearInterval(timer);
  }, [reducedMotion, shape, visible]);

  const setNearbyDots = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const nearby = Array.from(svg.querySelectorAll<SVGRectElement>("rect[data-dot-key]")).filter((rect) => {
      const bounds = rect.getBoundingClientRect();
      return Math.hypot(bounds.left + bounds.width / 2 - clientX, bounds.top + bounds.height / 2 - clientY) < 66;
    }).map((rect) => rect.dataset.dotKey!);
    setActiveDots((current) => current.length === nearby.length && current.every((key, index) => key === nearby[index]) ? current : nearby);
  }, []);

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "touch") setNearbyDots(event.clientX, event.clientY);
  };
  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "touch") return;
    touchPinned.current = true;
    setNearbyDots(event.clientX, event.clientY);
    if (touchTimer.current) clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => {
      touchPinned.current = false;
      setActiveDots([]);
    }, 700);
  };
  const clearPointer = () => {
    if (!touchPinned.current) setActiveDots([]);
  };
  useEffect(() => () => { if (touchTimer.current) clearTimeout(touchTimer.current); }, []);

  const keyFor = (x: number, y: number) => `${x}-${y}`;
  const allDots: Point[] = [];
  for (let y = 0; y < 15; y += 1) for (let x = 0; x < 20; x += 1) if (contains(shape, x, y)) allDots.push([x, y]);
  const largeDots = shape === "path" ? checkpoints : shape === "trend" ? [[17, 2] as Point] : [];

  const renderDot = ([x, y]: Point, index: number) => {
    const isLarge = largeDots.some(([pointX, pointY]) => pointX === x && pointY === y);
    const isEnd = shape === "trend" && x === 17 && y === 2;
    const isDocumentLine = shape === "document" && (y === 5 || y === 8 || y === 11) && x >= 7 && x <= (y === 11 ? 10 : 12);
    const color = isEnd ? colors[2] : colors[(x + y + index + (isDocumentLine ? 2 : 0)) % colors.length];
    const style = { "--dot-index": index } as CSSProperties;
    return <rect key={keyFor(x, y)} data-dot-key={keyFor(x, y)} className={activeDots.includes(keyFor(x, y)) ? "pixel-dot pixel-dot-active" : "pixel-dot"} style={style} x={68 + x * 27 - (isLarge ? 2 : 0)} y={58 + y * 27 - (isLarge ? 2 : 0)} width={isLarge ? 26 : 22} height={isLarge ? 26 : 22} rx={6} fill={color} />;
  };

  return <div className={`dot-visual dot-visual-${shape}${visible ? " is-visible" : ""}`} role="group" tabIndex={0} aria-label="Pixel artwork" onFocus={(event) => { if (event.target === event.currentTarget) { const bounds = svgRef.current?.getBoundingClientRect(); if (bounds) setNearbyDots(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2); } }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActiveDots([]); }}>
    <svg ref={svgRef} viewBox="0 0 680 520" onPointerMove={handlePointerMove} onPointerDown={handlePointerDown} onPointerLeave={clearPointer}>
      <defs><pattern id={patternId} width="27" height="27" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.5" fill="#e2e8f0" /></pattern></defs>
      <rect width="680" height="520" fill={`url(#${patternId})`} />
      {shape === "bars" ? skillBars.map((item, index) => {
        const x = item.x;
        const points = allDots.filter(([dotX]) => dotX >= x && dotX <= x + 1);
        const tipId = `skill-tip-${serviceIndex}-${index}`;
        const handleKey = (event: KeyboardEvent<SVGGElement>) => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveTip(index); }
        };
        return <g key={item.label}>
          <g className="skill-bar-group" role="button" tabIndex={0} aria-label={`${item.label}, ${Math.round(item.value * countProgress / 100)} percent. Show tip.`} aria-describedby={activeTip === index ? tipId : undefined} onClick={() => setActiveTip(index)} onKeyDown={handleKey} style={{ "--bar-delay": `${index * 60}ms` } as CSSProperties}>
            <rect className="skill-hit-area" x={68 + x * 27 - 8} y={58 + item.top * 27 - 6} width="70" height={(14 - item.top) * 27 + 34} />
            {points.map((point, dotIndex) => renderDot(point, dotIndex + index * 30))}
          </g>
          <text className="skill-percent" x={68 + (x + 1) * 27} y="482">{Math.round(item.value * countProgress / 100)}%</text>
          <text className="skill-label" x={68 + (x + 1) * 27} y="505">{item.label}</text>
        </g>;
      }) : allDots.map(renderDot)}
    </svg>
    {shape === "bars" && <div className={`skill-gap-tip${activeTip !== null ? " skill-gap-tip-visible" : ""}`} id={activeTip === null ? undefined : `skill-tip-${serviceIndex}-${activeTip}`} aria-live="polite">{activeTip === null ? "" : "Practice this with 3 mock questions this week."}</div>}
  </div>;
}

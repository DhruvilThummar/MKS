"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeVirtualWindow,
  getResponsiveGridColumns,
  type VirtualWindow,
} from "@/lib/virtual-window";

const VIRTUALIZE_THRESHOLD = 16;

export function VirtualGrid<T>({
  items,
  getKey,
  renderItem,
  gridClassName,
  gridRef,
  estimatedRowHeightPx = 380,
  initialRenderCount = VIRTUALIZE_THRESHOLD,
}: {
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  gridClassName: string;
  gridRef?: React.RefObject<HTMLDivElement | null>;
  estimatedRowHeightPx?: number;
  initialRenderCount?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const internalGridRef = useRef<HTMLDivElement | null>(null);
  const activeGridRef = gridRef ?? internalGridRef;
  const rowHeightRef = useRef(estimatedRowHeightPx);
  const shouldVirtualize = items.length > VIRTUALIZE_THRESHOLD;

  const [windowState, setWindowState] = useState<VirtualWindow>(() => {
    if (!shouldVirtualize) {
      return {
        startIndex: 0,
        endIndex: items.length,
        topSpacerPx: 0,
        bottomSpacerPx: 0,
      };
    }
    const end = Math.min(items.length, initialRenderCount);
    const remainingRows = Math.max(0, Math.ceil((items.length - end) / 4));
    return {
      startIndex: 0,
      endIndex: end,
      topSpacerPx: 0,
      bottomSpacerPx: remainingRows * estimatedRowHeightPx,
    };
  });

  const measureAndUpdate = useCallback(() => {
    if (!shouldVirtualize) {
      setWindowState({
        startIndex: 0,
        endIndex: items.length,
        topSpacerPx: 0,
        bottomSpacerPx: 0,
      });
      return;
    }

    const container = containerRef.current;
    const grid = activeGridRef.current;
    if (!container || typeof window === "undefined") return;

    const firstCard = grid?.firstElementChild as HTMLElement | null;
    if (firstCard) {
      const style = window.getComputedStyle(grid!);
      const rowGap = parseFloat(style.rowGap || "0") || 0;
      const measured = firstCard.getBoundingClientRect().height + rowGap;
      if (measured > 80) {
        rowHeightRef.current = measured;
      }
    }

    const rect = container.getBoundingClientRect();
    const columns = getResponsiveGridColumns(window.innerWidth);
    const scrollTopRelative = Math.max(0, -rect.top);

    const next = computeVirtualWindow({
      totalItems: items.length,
      columns,
      rowHeightPx: rowHeightRef.current,
      scrollTopRelative,
      viewportHeight: window.innerHeight || 800,
      overscanRows: 2,
    });

    setWindowState((prev) =>
      prev.startIndex === next.startIndex &&
      prev.endIndex === next.endIndex &&
      prev.topSpacerPx === next.topSpacerPx &&
      prev.bottomSpacerPx === next.bottomSpacerPx
        ? prev
        : next,
    );
  }, [activeGridRef, items.length, shouldVirtualize]);

  useEffect(() => {
    if (!shouldVirtualize) return;

    let rafId = 0;
    const schedule = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        measureAndUpdate();
      });
    };

    const initRaf = requestAnimationFrame(measureAndUpdate);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    const ro =
      typeof ResizeObserver !== "undefined" && activeGridRef.current
        ? new ResizeObserver(schedule)
        : null;
    if (ro && activeGridRef.current) {
      ro.observe(activeGridRef.current);
    }

    return () => {
      cancelAnimationFrame(initRaf);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
    };
  }, [activeGridRef, measureAndUpdate, shouldVirtualize]);

  const effectiveWindow: VirtualWindow = shouldVirtualize
    ? {
        startIndex: Math.min(windowState.startIndex, items.length),
        endIndex: Math.min(Math.max(windowState.endIndex, 1), items.length),
        topSpacerPx: windowState.topSpacerPx,
        bottomSpacerPx: windowState.bottomSpacerPx,
      }
    : {
        startIndex: 0,
        endIndex: items.length,
        topSpacerPx: 0,
        bottomSpacerPx: 0,
      };

  const visibleSlice = items.slice(effectiveWindow.startIndex, effectiveWindow.endIndex);

  return (
    <div
      ref={containerRef}
      style={
        shouldVirtualize
          ? {
              paddingTop: `${effectiveWindow.topSpacerPx}px`,
              paddingBottom: `${effectiveWindow.bottomSpacerPx}px`,
            }
          : undefined
      }
    >
      <div ref={activeGridRef} className={gridClassName}>
        {visibleSlice.map((item, idx) => (
          <div key={getKey(item)} data-gsap="catalog-card">
            {renderItem(item, effectiveWindow.startIndex + idx)}
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useRef, useState } from "react";
import { computeVirtualWindow } from "@/lib/virtual-window";

export type AuditLogRow = {
  id: string;
  createdAt: string;
  userId: string;
  action: string;
  entity: string;
  entityId: string | null;
  diffJson: string | null;
};

const ROW_HEIGHT_PX = 44;
const VIEWPORT_HEIGHT_PX = 560;
const VIRTUALIZE_THRESHOLD = 20;

export function VirtualAuditTable({ rows }: { rows: AuditLogRow[] }) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const shouldVirtualize = rows.length > VIRTUALIZE_THRESHOLD;

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !shouldVirtualize) return;
    setScrollTop(el.scrollTop);
  }, [shouldVirtualize]);

  const win = shouldVirtualize
    ? computeVirtualWindow({
        totalItems: rows.length,
        columns: 1,
        rowHeightPx: ROW_HEIGHT_PX,
        scrollTopRelative: scrollTop,
        viewportHeight: VIEWPORT_HEIGHT_PX,
        overscanRows: 5,
      })
    : {
        startIndex: 0,
        endIndex: rows.length,
        topSpacerPx: 0,
        bottomSpacerPx: 0,
      };

  const visibleRows = rows.slice(win.startIndex, win.endIndex);

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      style={shouldVirtualize ? { maxHeight: `${VIEWPORT_HEIGHT_PX}px` } : undefined}
      className="mt-6 overflow-auto border border-border"
    >
      <table className="w-full border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-text-muted">
          <tr>
            <th className="p-3">Timestamp</th>
            <th className="p-3">User ID</th>
            <th className="p-3">Action</th>
            <th className="p-3">Entity</th>
            <th className="p-3">Target</th>
            <th className="p-3">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {win.topSpacerPx > 0 && (
            <tr aria-hidden="true">
              <td colSpan={6} style={{ height: `${win.topSpacerPx}px`, padding: 0 }} />
            </tr>
          )}
          {visibleRows.map((log) => (
            <tr key={log.id} className="hover:bg-surface-alt/40">
              <td className="p-3 whitespace-nowrap">{log.createdAt}</td>
              <td className="p-3 font-mono">{log.userId.slice(0, 12)}...</td>
              <td className="p-3 font-medium">{log.action}</td>
              <td className="p-3">{log.entity}</td>
              <td className="p-3 font-mono">{log.entityId ?? "—"}</td>
              <td className="p-3 font-mono text-[11px] text-text-muted">
                {log.diffJson ?? "—"}
              </td>
            </tr>
          ))}
          {win.bottomSpacerPx > 0 && (
            <tr aria-hidden="true">
              <td colSpan={6} style={{ height: `${win.bottomSpacerPx}px`, padding: 0 }} />
            </tr>
          )}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="p-6 text-center text-text-muted">
                No audit events recorded yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

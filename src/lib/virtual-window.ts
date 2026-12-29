export type VirtualWindow = {
  startIndex: number;
  endIndex: number;
  topSpacerPx: number;
  bottomSpacerPx: number;
};

/**
 * Matches the responsive CatalogBrowser grid column breakpoints (`grid-cols-2 md:grid-cols-3 lg:grid-cols-4`).
 */
export function getResponsiveGridColumns(viewportWidth: number): number {
  if (viewportWidth >= 1024) return 4;
  if (viewportWidth >= 768) return 3;
  return 2;
}

/**
 * Computes windowed start/end indices and spacer heights for fixed-column virtualized grids/lists.
 */
export function computeVirtualWindow(options: {
  totalItems: number;
  columns: number;
  rowHeightPx: number;
  scrollTopRelative: number;
  viewportHeight: number;
  overscanRows?: number;
}): VirtualWindow {
  const totalItems = Math.max(0, options.totalItems);
  const columns = Math.max(1, Math.floor(options.columns));
  const rowHeightPx = Math.max(40, options.rowHeightPx);
  const overscanRows = Math.max(1, options.overscanRows ?? 2);

  if (totalItems === 0) {
    return { startIndex: 0, endIndex: 0, topSpacerPx: 0, bottomSpacerPx: 0 };
  }

  const totalRows = Math.ceil(totalItems / columns);
  const visibleStartRow = Math.max(
    0,
    Math.floor(options.scrollTopRelative / rowHeightPx) - overscanRows,
  );
  const visibleEndRow = Math.min(
    totalRows - 1,
    Math.ceil((options.scrollTopRelative + options.viewportHeight) / rowHeightPx) +
      overscanRows,
  );

  const clampedStartRow = Math.min(visibleStartRow, Math.max(0, totalRows - 1));
  const clampedEndRow = Math.max(clampedStartRow, visibleEndRow);

  const startIndex = clampedStartRow * columns;
  const endIndex = Math.min(totalItems, (clampedEndRow + 1) * columns);
  const topSpacerPx = clampedStartRow * rowHeightPx;
  const bottomSpacerPx = Math.max(0, totalRows - (clampedEndRow + 1)) * rowHeightPx;

  return {
    startIndex,
    endIndex,
    topSpacerPx,
    bottomSpacerPx,
  };
}

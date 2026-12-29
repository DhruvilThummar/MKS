import { describe, expect, it } from "vitest";
import { computeVirtualWindow, getResponsiveGridColumns } from "./virtual-window";

describe("virtual-window calculation helpers", () => {
  it("resolves responsive column counts matching Tailwind grid breakpoints", () => {
    expect(getResponsiveGridColumns(375)).toBe(2);
    expect(getResponsiveGridColumns(768)).toBe(3);
    expect(getResponsiveGridColumns(1280)).toBe(4);
  });

  it("windows large lists with accurate top/bottom spacers and overscan", () => {
    // 100 items in 2-col mobile layout = 50 rows x 300px = 15,000px
    const win = computeVirtualWindow({
      totalItems: 100,
      columns: 2,
      rowHeightPx: 300,
      scrollTopRelative: 3000, // row 10
      viewportHeight: 900, // 3 rows visible (10..13)
      overscanRows: 2, // render rows 8..15
    });

    expect(win.startIndex).toBe(16); // row 8 * 2
    expect(win.endIndex).toBe(32); // row (15 + 1) * 2
    expect(win.topSpacerPx).toBe(2400); // 8 * 300
    expect(win.bottomSpacerPx).toBe(10200); // (50 - 16) * 300
  });

  it("handles empty and short collections safely", () => {
    expect(
      computeVirtualWindow({
        totalItems: 0,
        columns: 2,
        rowHeightPx: 300,
        scrollTopRelative: 0,
        viewportHeight: 800,
      }),
    ).toEqual({
      startIndex: 0,
      endIndex: 0,
      topSpacerPx: 0,
      bottomSpacerPx: 0,
    });
  });
});

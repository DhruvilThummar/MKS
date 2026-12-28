import { describe, expect, it } from "vitest";
import {
  inferEtsyColumnMapping,
  mapCsvRowsToProducts,
  parseCsv,
} from "./csv-import";

describe("CSV bulk import helpers", () => {
  it("parses quoted multiline CSV fields and escaped quotes", () => {
    const csv = [
      'Title,Description,Price,Currency,URL,Listing ID,Category,Image',
      '"Sculpted ""Signet"" Ring","Line one,\nline two",450,EUR,https://www.etsy.com/listing/1234567/ring,1234567,Rings,https://i.etsystatic.com/a.jpg',
    ].join("\n");

    const parsed = parseCsv(csv);
    expect(parsed.headers).toHaveLength(8);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0].Title).toBe('Sculpted "Signet" Ring');
    expect(parsed.rows[0].Description).toContain("line two");

    const mapping = inferEtsyColumnMapping(parsed.headers);
    const mapped = mapCsvRowsToProducts(parsed.rows, mapping);
    expect(mapped[0].errors).toEqual([]);
    expect(mapped[0].etsyListingId).toBe("1234567");
    expect(mapped[0].priceEUR).toBe(450);
    expect(mapped[0].imageUrls).toEqual(["https://i.etsystatic.com/a.jpg"]);
  });

  it("flags missing title as an error and non-etsy URL as warning", () => {
    const parsed = parseCsv(
      "Title,URL,Price\n,https://evil.example/item,200",
    );
    const mapping = inferEtsyColumnMapping(parsed.headers);
    const mapped = mapCsvRowsToProducts(parsed.rows, mapping);
    expect(mapped[0].errors).toContain("Missing product title.");
    expect(mapped[0].etsyUrl).toBeNull();
  });

  it("collects multi-column IMAGE1..IMAGE3 photos from Etsy Shop Manager exports", () => {
    const csv = [
      "TITLE,DESCRIPTION,PRICE,CURRENCY_CODE,MATERIALS,IMAGE1,IMAGE2,IMAGE3",
      '"Gold Hoop Earrings","Everyday 14k gold hoops",310,GBP,"14k Gold",https://i.etsystatic.com/1.jpg,https://i.etsystatic.com/2.jpg,https://i.etsystatic.com/3.jpg',
    ].join("\n");

    const parsed = parseCsv(csv);
    const mapping = inferEtsyColumnMapping(parsed.headers);
    const mapped = mapCsvRowsToProducts(parsed.rows, mapping);
    expect(mapped[0].priceGBP).toBe(310);
    expect(mapped[0].metal).toBe("14k Gold");
    expect(mapped[0].imageUrls).toEqual([
      "https://i.etsystatic.com/1.jpg",
      "https://i.etsystatic.com/2.jpg",
      "https://i.etsystatic.com/3.jpg",
    ]);
  });
});

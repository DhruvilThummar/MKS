import { extractEtsyListingId, isAllowlistedEtsyUrl } from "@/lib/etsy";
import { slugify } from "@/lib/security";

export type ParsedCsvTable = {
  headers: string[];
  rows: Record<string, string>[];
};

export type CsvColumnMapping = {
  title: string;
  description: string;
  price: string;
  currency: string;
  etsyUrl: string;
  etsyListingId: string;
  metal: string;
  category: string;
  imageUrls: string;
};

export type MappedImportRow = {
  rowIndex: number;
  title: string;
  slug: string;
  description: string;
  priceEUR: number | null;
  priceGBP: number | null;
  priceType: "FIXED" | "ON_ETSY";
  etsyUrl: string | null;
  etsyListingId: string | null;
  metal: string | null;
  categoryName: string | null;
  imageUrls: string[];
  warnings: string[];
  errors: string[];
};

/**
 * RFC-4180 compliant CSV parser supporting quoted newlines and escaped double quotes.
 */
export function parseCsv(text: string): ParsedCsvTable {
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      records.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      records.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    records.push(row);
  }

  const nonEmpty = records.filter((r) => r.some((cell) => cell.length > 0));
  if (nonEmpty.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = nonEmpty[0];
  const rows = nonEmpty.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? "";
    });
    return record;
  });

  return { headers, rows };
}

export const SAMPLE_CSV_TEMPLATE = [
  "title,description,price,currency,etsyUrl,etsyListingId,metal,category,imageUrls",
  '"18k Gold Solitaire Diamond Ring","Handcrafted 18k solid gold band set with a sparkling round solitaire diamond.",480,EUR,https://www.etsy.com/listing/123456789/18k-gold-solitaire-ring,123456789,"18k Solid Gold",Rings,"https://i.etsystatic.com/example1.jpg|https://i.etsystatic.com/example2.jpg"',
].join("\n");

export function inferEtsyColumnMapping(headers: string[]): CsvColumnMapping {
  const find = (candidates: string[]) =>
    headers.find((h) =>
      candidates.some((c) => h.toLowerCase().includes(c)),
    ) ?? "";

  return {
    title: find(["title", "name"]),
    description: find(["description"]),
    price: find(["price"]),
    currency: find(["currency"]),
    etsyUrl: find(["url", "link"]),
    etsyListingId: find(["listing_id", "listing id", "sku", "id"]),
    metal: find(["material", "metal"]),
    category: find(["category", "section", "taxonomy"]),
    imageUrls: find(["image", "photo"]),
  };
}

export function mapCsvRowsToProducts(
  rows: Record<string, string>[],
  mapping: CsvColumnMapping,
  options: { allowEtsyMe?: boolean } = {},
): MappedImportRow[] {
  return rows.map((row, index) => {
    const warnings: string[] = [];
    const errors: string[] = [];

    const title = (mapping.title ? row[mapping.title] : "")?.trim() ?? "";
    const description = (mapping.description ? row[mapping.description] : "")?.trim() ?? "";
    const rawPrice = (mapping.price ? row[mapping.price] : "")?.trim() ?? "";
    const rawCurrency = ((mapping.currency ? row[mapping.currency] : "")?.trim() || "EUR").toUpperCase();
    const rawUrl = (mapping.etsyUrl ? row[mapping.etsyUrl] : "")?.trim() ?? "";
    const rawListingId = (mapping.etsyListingId ? row[mapping.etsyListingId] : "")?.trim() ?? "";
    const metal = (mapping.metal ? row[mapping.metal] : "")?.trim() || null;
    const categoryName = (mapping.category ? row[mapping.category] : "")?.trim() || null;
    const rawImages = (mapping.imageUrls ? row[mapping.imageUrls] : "")?.trim() ?? "";
    const extraEtsyImages: string[] = [];
    if (!mapping.imageUrls || /^image[_\s-]*1$/i.test(mapping.imageUrls)) {
      for (let slot = 1; slot <= 10; slot++) {
        const key = Object.keys(row).find((k) =>
          new RegExp(`^image[_\\s-]*${slot}$`, "i").test(k.trim()),
        );
        if (key && row[key]?.trim()) {
          extraEtsyImages.push(row[key].trim());
        }
      }
    }

    if (!title) {
      errors.push("Missing product title.");
    }

    const slug = slugify(title) || `imported-piece-${index + 1}`;
    const parsedPrice = rawPrice ? Number(rawPrice.replace(/[^0-9.]/g, "")) : NaN;
    let priceEUR: number | null = null;
    let priceGBP: number | null = null;
    let priceType: "FIXED" | "ON_ETSY" = "ON_ETSY";

    if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
      if (rawCurrency === "GBP") {
        priceGBP = Math.round(parsedPrice * 100) / 100;
        priceType = "FIXED";
      } else {
        priceEUR = Math.round(parsedPrice * 100) / 100;
        priceType = "FIXED";
        if (rawCurrency !== "EUR") {
          warnings.push(`Currency '${rawCurrency}' treated as EUR; review price before publishing.`);
        }
      }
    } else {
      warnings.push("Missing price; defaulted to 'View price on Etsy'.");
    }

    let etsyUrl: string | null = null;
    if (rawUrl) {
      if (isAllowlistedEtsyUrl(rawUrl, { allowShortlinks: options.allowEtsyMe })) {
        etsyUrl = rawUrl;
      } else {
        warnings.push("Etsy URL is not an allowlisted HTTPS Etsy link and was skipped.");
      }
    } else {
      warnings.push("Missing Etsy URL.");
    }

    const etsyListingId =
      rawListingId || (etsyUrl ? extractEtsyListingId(etsyUrl) : null) || null;

    const combinedRawImages = [rawImages, ...extraEtsyImages].filter(Boolean).join("|");
    const imageUrls = combinedRawImages
      ? Array.from(
          new Set(
            combinedRawImages
              .split(/[|,\s]+/)
              .map((item) => item.trim())
              .filter((item) => item.startsWith("https://")),
          ),
        ).slice(0, 8)
      : [];

    if (imageUrls.length === 0) {
      warnings.push("Missing product images.");
    }
    if (!categoryName) {
      warnings.push("Missing category.");
    }

    return {
      rowIndex: index + 1,
      title,
      slug,
      description: description || "Imported draft description. Update in brand voice before publishing.",
      priceEUR,
      priceGBP,
      priceType,
      etsyUrl,
      etsyListingId,
      metal,
      categoryName,
      imageUrls,
      warnings,
      errors,
    };
  });
}

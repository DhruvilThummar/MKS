"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { createIdempotencyKey } from "@/lib/async-utils";
import {
  inferEtsyColumnMapping,
  mapCsvRowsToProducts,
  parseCsv,
  SAMPLE_CSV_TEMPLATE,
  type CsvColumnMapping,
} from "@/lib/csv-import";

export function CsvImporter({ allowEtsyMe }: { allowEtsyMe: boolean }) {
  const [csvText, setCsvText] = useState("");
  const [mapping, setMapping] = useState<CsvColumnMapping>({
    title: "",
    description: "",
    price: "",
    currency: "",
    etsyUrl: "",
    etsyListingId: "",
    metal: "",
    category: "",
    imageUrls: "",
  });
  const [importing, setImporting] = useState(false);
  const importingRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey("csv"));
  const [result, setResult] = useState<{
    createdCount: number;
    updatedCount: number;
    skippedCount: number;
    rowWarnings: Array<{ rowIndex: number; title: string; warnings: string[]; errors: string[] }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const table = useMemo(() => (csvText ? parseCsv(csvText) : { headers: [], rows: [] }), [csvText]);
  const preview = useMemo(
    () =>
      table.rows.length
        ? mapCsvRowsToProducts(table.rows, mapping, { allowEtsyMe })
        : [],
    [table.rows, mapping, allowEtsyMe],
  );

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    const parsed = parseCsv(text);
    setMapping(inferEtsyColumnMapping(parsed.headers));
    setResult(null);
    setError(null);
    idempotencyKeyRef.current = createIdempotencyKey("csv");
  }

  async function handleImport() {
    if (importingRef.current) return;
    importingRef.current = true;
    setError(null);
    setImporting(true);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({ csvText, mapping }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Import failed.");
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      importingRef.current = false;
      setImporting(false);
    }
  }

  function handleDownloadTemplate() {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mks-products-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const mappingFields: Array<{ key: keyof CsvColumnMapping; label: string }> = [
    { key: "title", label: "Title *" },
    { key: "description", label: "Description" },
    { key: "price", label: "Price" },
    { key: "currency", label: "Currency" },
    { key: "etsyUrl", label: "Etsy Listing URL" },
    { key: "etsyListingId", label: "Etsy Listing ID" },
    { key: "metal", label: "Metal / Material" },
    { key: "category", label: "Category" },
    { key: "imageUrls", label: "Image URLs" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-6 border border-border bg-bg p-5 sm:grid-cols-2 sm:p-6">
        <div className="space-y-2 text-xs leading-5 text-text-muted">
          <p className="font-medium uppercase tracking-[0.14em] text-text">
            Option 1 · Export Directly from Etsy
          </p>
          <p>
            In Etsy Seller Dashboard, go to{" "}
            <strong className="text-text">Settings → Options → Download Data</strong>{" "}
            and click <strong className="text-text">Download CSV</strong> under{" "}
            <em>Currently for Sale Listings</em>. It includes{" "}
            <code>TITLE</code>, <code>DESCRIPTION</code>, <code>PRICE</code>,{" "}
            <code>CURRENCY_CODE</code>, <code>MATERIALS</code>, and{" "}
            <code>IMAGE1</code>–<code>IMAGE10</code> (all imported automatically).
          </p>
          <p>
            Tip: Before uploading, you can open that CSV in Excel or Google Sheets to add{" "}
            <code>etsyUrl</code> and <code>category</code> columns.
          </p>
        </div>

        <div className="space-y-3 text-xs leading-5 text-text-muted sm:border-l sm:border-border sm:pl-6">
          <p className="font-medium uppercase tracking-[0.14em] text-text">
            Option 2 · Fill MKS CSV Template
          </p>
          <p>
            Download our ready-to-fill CSV template, edit in Excel or Google Sheets, export as{" "}
            <strong className="text-text">.csv</strong>, and upload below. Separate multiple image URLs with <code>|</code>.
          </p>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex min-h-9 items-center border border-text bg-bg px-4 text-[11px] font-medium uppercase tracking-[0.12em] text-text transition-colors hover:bg-text hover:text-white"
          >
            Download Sample CSV Template
          </button>
        </div>
      </div>

      <div className="border border-border bg-surface-alt p-5 sm:p-6">
        <label className="block text-xs font-medium">
          Upload Etsy Listings CSV
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileSelect}
            className="mt-3 block w-full text-xs text-text-muted file:mr-4 file:min-h-10 file:border file:border-border file:bg-bg file:px-4 file:text-xs file:font-medium"
          />
        </label>
        <p className="mt-2 text-xs text-text-muted">
          New rows are imported as Drafts. Existing products matched by Etsy Listing ID are updated.
        </p>
      </div>

      {table.headers.length > 0 && (
        <div className="border border-border bg-bg p-6 space-y-6">
          <h2 className="font-serif text-2xl">Map CSV Columns</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {mappingFields.map((field) => (
              <label key={field.key} className="block text-xs font-medium">
                {field.label}
                <select
                  value={mapping[field.key]}
                  onChange={(e) =>
                    setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm"
                >
                  <option value="">— Skip —</option>
                  {table.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      {preview.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl">
              Preview ({preview.length} rows)
            </h2>
            <button
              type="button"
              disabled={importing}
              onClick={handleImport}
              className="min-h-11 bg-text px-6 text-xs font-medium text-white disabled:opacity-50"
            >
              {importing ? "Importing..." : `Import ${preview.length} rows as Drafts`}
            </button>
          </div>

          <div className="overflow-x-auto border border-border">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border bg-surface-alt text-text-muted">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Title</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Etsy ID</th>
                  <th className="p-3">Warnings / Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {preview.slice(0, 50).map((row) => (
                  <tr key={row.rowIndex}>
                    <td className="p-3">{row.rowIndex}</td>
                    <td className="p-3 font-medium">{row.title || "(missing)"}</td>
                    <td className="p-3">
                      {row.priceEUR ? `€${row.priceEUR}` : row.priceGBP ? `£${row.priceGBP}` : "On Etsy"}
                    </td>
                    <td className="p-3">{row.categoryName ?? "—"}</td>
                    <td className="p-3">{row.etsyListingId ?? "—"}</td>
                    <td className="p-3 text-text-muted">
                      {[...row.errors, ...row.warnings].join(" · ") || "OK"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border border-text bg-surface-alt p-4 text-xs"
        >
          <span>{error}</span>
          {preview.length > 0 && (
            <button
              type="button"
              disabled={importing}
              onClick={handleImport}
              className="mks-btn-outline min-h-9 px-3 text-[11px] uppercase tracking-[0.12em]"
            >
              Retry import
            </button>
          )}
        </div>
      )}

      {result && (
        <div className="border border-border bg-surface-alt p-6 text-sm space-y-3">
          <p className="font-medium">
            Import complete: {result.createdCount} created as drafts,{" "}
            {result.updatedCount} updated, {result.skippedCount} skipped.
          </p>
          <Link href="/admin/products" className="inline-block underline underline-offset-4 text-xs">
            View Products →
          </Link>
        </div>
      )}
    </div>
  );
}

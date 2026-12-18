"use client";

import {
  INDICATIVE_PRICE_NOTE,
  resolveProductPrice,
  type PriceInput,
} from "@/lib/currency";
import { useCurrency } from "./currency-context";

export function ProductPriceDisplay({ product }: { product: PriceInput }) {
  const { currency, eurToGbpRate } = useCurrency();
  const resolved = resolveProductPrice(product, currency, eurToGbpRate);

  return (
    <div className="mt-5">
      <p className="text-base font-medium text-text">
        {resolved.formatted}
        {resolved.amount !== null && (
          <span className="ml-2 text-xs font-normal text-text-muted">
            ({resolved.basisLabel})
          </span>
        )}
      </p>
      <p className="mt-2 text-xs leading-5 text-text-muted">
        {INDICATIVE_PRICE_NOTE}
      </p>
    </div>
  );
}

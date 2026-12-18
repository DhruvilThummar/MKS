"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useSyncExternalStore } from "react";
import { CURRENCY_COOKIE, type CurrencyCode } from "@/lib/currency";

type CurrencyContextValue = {
  currency: CurrencyCode;
  eurToGbpRate: number;
  setCurrency: (next: CurrencyCode) => void;
};

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "EUR",
  eurToGbpRate: 0.855,
  setCurrency: () => {},
});

function subscribeCurrency(callback: () => void) {
  window.addEventListener("mks:currency-changed", callback);
  return () => window.removeEventListener("mks:currency-changed", callback);
}

function readCurrencyCookie(): CurrencyCode | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CURRENCY_COOKIE}=`));
  const val = match?.slice(CURRENCY_COOKIE.length + 1);
  return val === "GBP" ? "GBP" : val === "EUR" ? "EUR" : null;
}

export function CurrencyProvider({
  defaultCurrency,
  eurToGbpRate,
  children,
}: {
  defaultCurrency: CurrencyCode;
  eurToGbpRate: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const currency = useSyncExternalStore(
    subscribeCurrency,
    () => readCurrencyCookie() ?? defaultCurrency,
    () => defaultCurrency,
  );

  function setCurrency(next: CurrencyCode) {
    document.cookie = `${CURRENCY_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent("mks:currency-changed"));
    router.refresh();
  }

  return (
    <CurrencyContext.Provider value={{ currency, eurToGbpRate, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

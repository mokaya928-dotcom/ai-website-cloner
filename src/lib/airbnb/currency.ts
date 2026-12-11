import type { CurrencyOption } from "@/types/airbnb";

export const CURRENCIES: CurrencyOption[] = [
  { code: "KES", name: "Kenyan shilling", symbol: "KSh\u00a0", rateFromKes: 1 },
  { code: "USD", name: "United States dollar", symbol: "$", rateFromKes: 1 / 129 },
  { code: "EUR", name: "Euro", symbol: "€", rateFromKes: 1 / 138 },
  { code: "GBP", name: "Pound sterling", symbol: "£", rateFromKes: 1 / 163 },
];

export function formatPrice(priceKes: number, currency: CurrencyOption): string {
  const converted = Math.max(1, Math.round(priceKes * currency.rateFromKes));
  return currency.symbol + converted.toLocaleString("en-US");
}

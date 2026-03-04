/**
 * mln ko‘rinsa UZS ko‘rinmasin, UZS ko‘rinsa mln chiqmasin.
 * value >= 1_000_000 → "19,5 mln" (UZS yo‘q)
 * value < 1_000_000  → "500 000 UZS" (mln yo‘q)
 */
export function formatCurrencyMln(
  value: number,
  moneyType: string = "UZS",
): string {
  if (value >= 1_000_000_000_000) {
    const trln = value / 1_000_000_000_000;
    const formatted =
      trln % 1 === 0 ? `${trln}` : trln.toFixed(1).replace(".", ",");
    return `${formatted} trln`;
  }
  if (value >= 1_000_000_000) {
    const mlrd = value / 1_000_000_000;
    const formatted =
      mlrd % 1 === 0 ? `${mlrd}` : mlrd.toFixed(1).replace(".", ",");
    return `${formatted} mlrd`;
  }
  if (value >= 1_000_000) {
    const mln = value / 1_000_000;
    const formatted =
      mln % 1 === 0 ? `${mln}` : mln.toFixed(1).replace(".", ",");
    return `${formatted} mln`;
  }
  const suffix = moneyType ? ` ${moneyType}` : "";
  return `${new Intl.NumberFormat("uz-UZ").format(value)}${suffix}`;
}

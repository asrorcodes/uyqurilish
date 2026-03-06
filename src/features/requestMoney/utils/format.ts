export function formatCurrencyMln(
  value: number,
  moneyType: string = "UZS",
): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);

  if (abs >= 1_000_000_000_000) {
    const trln = abs / 1_000_000_000_000;
    const formatted =
      trln % 1 === 0 ? `${trln}` : trln.toFixed(1).replace(".", ",");
    return `${sign}${formatted} trln`;
  }
  if (abs >= 1_000_000_000) {
    const mlrd = abs / 1_000_000_000;
    const formatted =
      mlrd % 1 === 0 ? `${mlrd}` : mlrd.toFixed(1).replace(".", ",");
    return `${sign}${formatted} mlrd`;
  }
  if (abs >= 1_000_000) {
    const mln = abs / 1_000_000;
    const formatted =
      mln % 1 === 0 ? `${mln}` : mln.toFixed(1).replace(".", ",");
    return `${sign}${formatted} mln`;
  }
  const suffix = moneyType ? ` ${moneyType}` : "";
  return `${sign}${new Intl.NumberFormat("uz-UZ").format(abs)}${suffix}`;
}

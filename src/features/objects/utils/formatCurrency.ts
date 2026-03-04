/**
 * Summani valyuta (UZS/USD) bilan formatlash.
 */
export const formatCurrency = (amount: number, moneyType: string): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: moneyType === 'USD' ? 'USD' : 'UZS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

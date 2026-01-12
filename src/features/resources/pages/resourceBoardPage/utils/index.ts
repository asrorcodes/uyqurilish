export const utils = {
  formatCurrency: (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  },

  getStatusBadgeClass: (status: string) => {
    switch (status) {
      case 'PENDING':
      case 'ACCEPTED':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'DONE':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  },
};

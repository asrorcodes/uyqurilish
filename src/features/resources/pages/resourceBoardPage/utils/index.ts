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
      case 'REQUEST':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'REJECTED':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'SEND':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'ACCEPTED':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  },
};

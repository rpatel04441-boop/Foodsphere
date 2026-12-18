import { useAuth } from '../context/AuthContext';

export function useCurrency() {
  const { publicSettings } = useAuth();
  const symbol = publicSettings?.currency_symbol || '₹';

  const formatCurrency = (val) => {
    const num = Number(val ?? 0);
    return `${symbol}${num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return { symbol, formatCurrency };
}

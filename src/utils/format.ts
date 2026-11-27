export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const fraction = Math.round(Math.abs(value) * 100) % 100 !== 0;
  return `EGP ${value.toLocaleString('en-EG', {
    minimumFractionDigits: fraction ? 2 : 0,
    maximumFractionDigits: fraction ? 2 : 0,
  })}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function specLine(product: {
  processor?: string | null;
  ram?: string | null;
  storage?: string | null;
  graphicsCard?: string | null;
}): string {
  return [product.processor, product.ram, product.storage, product.graphicsCard].filter(Boolean).join(' · ');
}

export function stockLabel(quantity: number): { label: string; tone: 'ok' | 'low' | 'out' } {
  if (quantity <= 0) return { label: 'Out of stock', tone: 'out' };
  if (quantity <= 4) return { label: `Only ${quantity} left`, tone: 'low' };
  return { label: 'In stock', tone: 'ok' };
}

export function humanize(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (char) => char.toUpperCase());
}

export function passwordScore(password: string): { score: number; label: string; hint: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const label = score <= 1 ? 'Weak' : score <= 3 ? 'Okay' : 'Strong';
  const hint = password.length < 8
    ? 'Use at least 8 characters, with letters and a number.'
    : score < 4
      ? 'Add mixed case, a number, or a symbol to strengthen it.'
      : 'This password meets the strength hint.';
  return { score, label, hint };
}

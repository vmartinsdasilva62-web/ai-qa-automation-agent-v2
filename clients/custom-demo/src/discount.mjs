export function totalWithDiscount(total, percent) {
  if (!Number.isFinite(total) || total < 0 || !Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error('Invalid values');
  return Math.round(total * (100-percent))/100;
}

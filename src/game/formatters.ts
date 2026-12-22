export function formatIndianNumber(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

/**
 * Formats an amount in Lakhs (1 Lakh = ₹1,00,000; 100 Lakhs = ₹1.00 Crore).
 */
export function formatRupeesFromLakhs(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${cr.toFixed(cr % 1 === 0 ? 0 : 2)} Cr`;
  }
  return `₹${Math.round(lakhs)} Lakh`;
}

export function formatRupeesExact(rupees: number): string {
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

export function formatMeters(meters: number): string {
  return `${meters.toFixed(1)} m`;
}

export function formatSpeedKph(kph: number): string {
  return `${kph.toFixed(1)} km/h`;
}

export function getBidIncrementLakhs(currentLakhs: number): number {
  if (currentLakhs < 100) return 20; // +₹20 L under ₹1 Cr
  if (currentLakhs < 300) return 25; // +₹25 L up to ₹3 Cr
  if (currentLakhs < 700) return 50; // +₹50 L up to ₹7 Cr
  return 100; // +₹1 Cr above ₹7 Cr
}

export function computeBasePriceLakhs(rating: number, clutch: number): number {
  const score = rating * 0.68 + clutch * 0.32;
  if (score >= 92) return 200; // ₹2 Cr marquee
  if (score >= 86) return 150;
  if (score >= 80) return 100;
  if (score >= 72) return 50;
  return 30;
}

export function computeEstimatedAuctionValueLakhs(rating: number, clutch: number): number {
  // Higher clutch abilities scale auction valuation non-linearly!
  const clutchMultiplier = 0.72 + Math.pow(clutch / 100, 1.9) * 1.48;
  const ratingBase = Math.max(40, Math.pow(Math.max(50, rating) / 60, 3.2) * 145);
  const raw = ratingBase * clutchMultiplier;
  return Math.max(30, Math.round(raw / 10) * 10);
}

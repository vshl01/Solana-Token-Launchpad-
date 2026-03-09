// export const calculateTokenAmount = (
//   solAmount: number,
//   tokenPrice: number,
// ): number => {
//   return solAmount / tokenPrice;
// };

// export const calculateTotalCost = (
//   tokenAmount: number,
//   tokenPrice: number,
// ): number => {
//   return tokenAmount * tokenPrice;
// };

// export const applyDiscount = (
//   amount: number,
//   discountPercent: number,
// ): number => {
//   return amount * (1 - discountPercent / 100);
// };
export function calculateCost(amount: number, tiers: any[], flatPrice: number) {
 if (!tiers || tiers.length === 0) return amount * flatPrice;

 let remaining = amount;
 let cost = 0;

 for (const tier of tiers) {
  const capacity = tier.maxAmount - tier.minAmount;

  const used = Math.min(capacity, remaining);

  cost += used * tier.pricePerToken;

  remaining -= used;

  if (remaining <= 0) break;
 }

 if (remaining > 0) {
  cost += remaining * flatPrice;
 }

 return cost;
}
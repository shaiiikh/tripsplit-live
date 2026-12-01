// Formats whole rupees the Pakistani way (1,00,000 grouping is not used; en-PK prints
// 100,000). Kept separate from any animation code so phones load no extra JavaScript.
const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

export const formatPkr = (n: number) => pkr.format(n);

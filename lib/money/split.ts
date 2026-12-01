// Money maths for a shared trip (docs/SPEC.md section 3). Pure functions on whole rupees,
// no I/O, so every rule is unit tested. Only approved friends are passed in, in join order.

export type TripCosts = { transportPkr: number; hotelPkr: number; foodPkr: number };
export type PaymentStatus = "paid" | "partly" | "owes";

/** "due-now" when the trip is this month (zero months left). */
export type MonthlySaving = number | "due-now";

export type FriendMoney = {
  sharePkr: number;
  paidPkr: number;
  owedPkr: number;
  status: PaymentStatus;
  monthlySaving: MonthlySaving;
};

export type RoomMoney = {
  totalPkr: number;
  friends: FriendMoney[];
  collectedPkr: number;
  stillOwedPkr: number;
  /** 0 to 1: money paid towards shares (overpayment is not counted twice). */
  progress: number;
  /** The largest share's monthly saving, shown on the projector as "up to". Null with no friends. */
  monthlyPerPersonUpTo: MonthlySaving | null;
};

export function tripTotal(costs: TripCosts): number {
  return costs.transportPkr + costs.hotelPkr + costs.foodPkr;
}

/**
 * Splits a total into `count` whole-rupee shares that add up exactly to the total.
 * Everyone pays floor(total / count); the first `remainder` friends by join order pay one
 * rupee more.
 */
export function splitShares(totalPkr: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(totalPkr / count);
  const remainder = totalPkr - base * count;
  return Array.from({ length: count }, (_, i) => (i < remainder ? base + 1 : base));
}

/** Rounded up, so saving that much every month always covers what is owed. */
export function monthlySaving(owedPkr: number, months: number): MonthlySaving {
  if (owedPkr <= 0) return 0;
  if (months <= 0) return "due-now";
  return Math.ceil(owedPkr / months);
}

/** A share of 0 (a total smaller than the number of friends) counts as paid: nothing is owed. */
export function paymentStatus(sharePkr: number, paidPkr: number): PaymentStatus {
  if (paidPkr >= sharePkr) return "paid";
  return paidPkr > 0 ? "partly" : "owes";
}

/** Everything the screens show, from the trip costs and each approved friend's payments. */
export function roomMoney(costs: TripCosts, months: number, paidByFriend: number[]): RoomMoney {
  const totalPkr = tripTotal(costs);
  const shares = splitShares(totalPkr, paidByFriend.length);

  const friends = shares.map((sharePkr, i) => {
    const paidPkr = paidByFriend[i];
    const owedPkr = Math.max(0, sharePkr - paidPkr);
    return {
      sharePkr,
      paidPkr,
      owedPkr,
      status: paymentStatus(sharePkr, paidPkr),
      monthlySaving: monthlySaving(owedPkr, months),
    };
  });

  const collectedPkr = friends.reduce((sum, f) => sum + f.paidPkr, 0);
  const stillOwedPkr = friends.reduce((sum, f) => sum + f.owedPkr, 0);
  const paidTowardsShares = friends.reduce((sum, f) => sum + Math.min(f.paidPkr, f.sharePkr), 0);
  const largestShare = shares[0];

  return {
    totalPkr,
    friends,
    collectedPkr,
    stillOwedPkr,
    progress: totalPkr > 0 && friends.length > 0 ? paidTowardsShares / totalPkr : 0,
    monthlyPerPersonUpTo: largestShare === undefined ? null : monthlySaving(largestShare, months),
  };
}

// Money maths (SPEC 3): exact splits, statuses, savings and room totals, including edge cases.
import { describe, expect, it } from "vitest";
import { monthlySaving, paymentStatus, roomMoney, splitShares, tripTotal } from "@/lib/money/split";

const hunza = { transportPkr: 90_000, hotelPkr: 60_000, foodPkr: 30_001 };

describe("splitShares", () => {
  it("returns no shares for zero friends", () => {
    expect(splitShares(180_001, 0)).toEqual([]);
  });

  it("gives the extra rupees to the first friends by join order", () => {
    expect(splitShares(10, 3)).toEqual([4, 3, 3]);
    expect(splitShares(180_001, 4)).toEqual([45_001, 45_000, 45_000, 45_000]);
  });

  it("handles a total smaller than the number of friends", () => {
    expect(splitShares(2, 5)).toEqual([1, 1, 0, 0, 0]);
  });

  it("always adds up exactly to the total (1,000 random rooms)", () => {
    let seed = 42;
    const random = () => (seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31;
    for (let i = 0; i < 1000; i++) {
      const total = 1 + Math.floor(random() * 15_000_000);
      const count = 1 + Math.floor(random() * 60);
      const shares = splitShares(total, count);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
      const base = Math.floor(total / count);
      shares.forEach((share, j) => expect(share).toBe(base + (j < total % count ? 1 : 0)));
      expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
      expect(shares.every(Number.isInteger)).toBe(true);
    }
  });
});

describe("monthlySaving", () => {
  it("rounds up so the savings cover what is owed", () => {
    expect(monthlySaving(10_000, 3)).toBe(3334);
    expect(monthlySaving(9_000, 3)).toBe(3000);
  });

  it("says due now when no months are left", () => {
    expect(monthlySaving(5_000, 0)).toBe("due-now");
  });

  it("is zero, not due now, when nothing is owed and no months are left", () => {
    expect(monthlySaving(0, 0)).toBe(0);
  });

  it("is zero when nothing is owed", () => {
    expect(monthlySaving(0, 6)).toBe(0);
  });
});

describe("paymentStatus", () => {
  it("is paid at or above the share, partly in between, owes at zero", () => {
    expect(paymentStatus(1000, 1000)).toBe("paid");
    expect(paymentStatus(1000, 1500)).toBe("paid");
    expect(paymentStatus(1000, 1)).toBe("partly");
    expect(paymentStatus(1000, 0)).toBe("owes");
  });

  it("counts a share of 0 as paid, because nothing is owed", () => {
    expect(paymentStatus(0, 0)).toBe("paid");
  });
});

describe("roomMoney", () => {
  it("totals the three costs", () => {
    expect(tripTotal(hunza)).toBe(180_001);
  });

  it("has nothing to split with zero friends", () => {
    const room = roomMoney(hunza, 3, []);
    expect(room).toMatchObject({
      totalPkr: 180_001,
      friends: [],
      collectedPkr: 0,
      stillOwedPkr: 0,
      progress: 0,
      monthlyPerPersonUpTo: null,
    });
  });

  it("computes owed, collected and progress for a mixed room", () => {
    const room = roomMoney(hunza, 3, [45_001, 20_000, 0, 50_000]);
    expect(room.friends.map((f) => f.sharePkr)).toEqual([45_001, 45_000, 45_000, 45_000]);
    expect(room.friends.map((f) => f.status)).toEqual(["paid", "partly", "owes", "paid"]);
    expect(room.friends.map((f) => f.owedPkr)).toEqual([0, 25_000, 45_000, 0]);
    expect(room.collectedPkr).toBe(115_001);
    expect(room.stillOwedPkr).toBe(70_000);
    // Overpayment (50,000 on a 45,000 share) counts only up to the share.
    expect(room.progress).toBeCloseTo((45_001 + 20_000 + 0 + 45_000) / 180_001, 10);
    expect(room.monthlyPerPersonUpTo).toBe(15_001);
  });

  it("never passes 100 percent progress, even when everyone overpays", () => {
    const room = roomMoney({ transportPkr: 1000, hotelPkr: 0, foodPkr: 0 }, 1, [900, 900]);
    expect(room.progress).toBe(1);
    expect(room.stillOwedPkr).toBe(0);
    expect(room.collectedPkr).toBe(1800);
  });

  it("shows due now for friends who owe when the trip is this month", () => {
    const room = roomMoney(hunza, 0, [0, 90_001]);
    expect(room.friends.map((f) => f.monthlySaving)).toEqual(["due-now", 0]);
    expect(room.monthlyPerPersonUpTo).toBe("due-now");
  });

  it("keeps every amount a whole rupee", () => {
    const room = roomMoney({ transportPkr: 99_999, hotelPkr: 7, foodPkr: 13 }, 7, [1, 2, 3, 4, 5, 6, 7]);
    for (const f of room.friends) {
      expect(Number.isInteger(f.sharePkr) && Number.isInteger(f.owedPkr)).toBe(true);
      expect(Number.isInteger(f.monthlySaving)).toBe(true);
    }
  });
});

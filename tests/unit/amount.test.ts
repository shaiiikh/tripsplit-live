// Amount parsing: every "break the UI" amount from SPEC 8 ends in a clear answer.
import { describe, expect, it } from "vitest";
import { parseAmount } from "@/lib/money/amount";

describe("parseAmount accepts", () => {
  it.each([
    ["5000", 5000],
    ["  5000  ", 5000],
    ["5,000", 5000],
    ["1,00,000", 100_000],
    ["Rs 2500", 2500],
    ["PKR 2500", 2500],
    ["rs.750", 750],
    ["+300", 300],
    ["1500.00", 1500],
    ["۵۰۰۰", 5000],
    ["٥٠٠٠", 5000],
    ["۵،۰۰۰", 5000],
    ["0007", 7],
    ["５０００", 5000],
    ["Rs. 5,000/-", 5000],
    ["5000/-", 5000],
    ["5,000 Rs", 5000],
    ["50,000", 50_000],
    ["‏۵۰۰۰", 5000],
    ["5​000", 5000],
    ["‎5000", 5000],
  ])("%s as %i", (input, value) => {
    expect(parseAmount(input)).toEqual({ ok: true, value });
  });
});

describe("parseAmount rejects", () => {
  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["abc", "not_a_number"],
    ["5k", "not_a_number"],
    ["1e9", "not_a_number"],
    ["0x10", "not_a_number"],
    ["NaN", "not_a_number"],
    ["Infinity", "not_a_number"],
    ["12.5", "decimal"],
    [".5", "decimal"],
    ["-500", "negative"],
    ["0", "too_small"],
    ["100001", "too_large"],
    ["99999999999999999999999", "too_large"],
    ["<script>1</script>", "not_a_number"],
    ["١٢٣٫٤", "decimal"],
    ["۱۲٫۵۰", "decimal"],
    ["1.000", "decimal"],
    ["100.000", "decimal"],
    ["1,5", "not_a_number"],
    ["5,0,0", "not_a_number"],
    ["50 50", "not_a_number"],
    ["0.00", "too_small"],
    ["Rs-5", "negative"],
  ])("%s as %s", (input, error) => {
    expect(parseAmount(input)).toEqual({ ok: false, error });
  });
});

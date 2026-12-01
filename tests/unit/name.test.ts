// Name normalisation: hidden text and look-alike characters cannot get past the rules.
import { describe, expect, it } from "vitest";
import { nameProblem, normalizeName } from "@/features/friends/name";

describe("normalizeName", () => {
  it("turns full-width digits and letters into plain ones", () => {
    expect(normalizeName("０３００")).toBe("0300");
  });
  it("removes tag and zero-width characters", () => {
    expect(normalizeName("Ali󠁩󠁧​")).toBe("Ali");
  });
  it("cuts stacks of combining marks", () => {
    expect([...normalizeName("a" + "́".repeat(100))].length).toBe(3);
  });
});

describe("nameProblem", () => {
  it.each([
    ["Ayesha", null],
    ["０３００１２３４５６７", "Use your first name only, no numbers or emails."],
    ["ali＠gmail.com", "Use your first name only, no numbers or emails."],
    ["   ", "Enter your first name."],
  ])("%s", (input, problem) => {
    expect(nameProblem(input)).toBe(problem);
  });
});

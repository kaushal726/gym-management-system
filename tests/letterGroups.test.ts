import { describe, expect, it } from "vitest";
import { INDEX_LETTERS, firstLetter, groupByLetter, nearestLetter } from "../web/src/lib/letterGroups.ts";

describe("firstLetter", () => {
  it("uses the first letter, ignoring case, spaces and accents", () => {
    expect(firstLetter("ravi")).toBe("R");
    expect(firstLetter("  Amit")).toBe("A");
    expect(firstLetter("Élan")).toBe("E");
  });
  it("puts digits, Hindi and empty names under #", () => {
    expect(firstLetter("9 Fit")).toBe("#");
    expect(firstLetter("राहुल")).toBe("#");
    expect(firstLetter("")).toBe("#");
  });
});

describe("groupByLetter", () => {
  const names = ["sunil", "Amit", "राहुल", "anil", "Zoya", "Suresh", "1st Member", "amit"];
  const groups = groupByLetter(names, (n) => n);

  it("keeps every item exactly once", () => {
    expect(groups.flatMap((g) => g.items).sort()).toEqual([...names].sort());
  });
  it("orders letters A to Z with # last, and names within a letter", () => {
    expect(groups.map((g) => g.letter)).toEqual(["A", "S", "Z", "#"]);
    expect(groups[0].items.map((n) => n.toLowerCase())).toEqual(["amit", "amit", "anil"]);
    expect(groups[1].items).toEqual(["sunil", "Suresh"]);
  });
  it("puts each item under its own first letter", () => {
    for (const g of groups) for (const n of g.items) expect(firstLetter(n)).toBe(g.letter);
  });
  it("gives nothing for an empty list and does not change the input", () => {
    const input = ["b", "a"];
    expect(groupByLetter([], (n: string) => n)).toEqual([]);
    groupByLetter(input, (n) => n);
    expect(input).toEqual(["b", "a"]);
  });
});

describe("nearestLetter", () => {
  const available = new Set(["B", "M", "#"]);
  it("keeps a letter that has names", () => expect(nearestLetter("M", available)).toBe("M"));
  it("moves to the next letter that has names", () => expect(nearestLetter("C", available)).toBe("M"));
  it("falls back to the last earlier one when nothing follows", () => expect(nearestLetter("#", new Set(["B"]))).toBe("B"));
  it("always lands on an available letter for every letter", () => {
    for (const l of INDEX_LETTERS) expect(available.has(nearestLetter(l, available)!)).toBe(true);
  });
  it("is null when there are no names or the letter is unknown", () => {
    expect(nearestLetter("A", new Set())).toBeNull();
    expect(nearestLetter("?", available)).toBeNull();
  });
});

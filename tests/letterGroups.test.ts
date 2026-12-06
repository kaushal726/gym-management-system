import { describe, expect, it } from "vitest";
import { firstLetter, groupByLetter } from "../web/src/lib/letterGroups.ts";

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

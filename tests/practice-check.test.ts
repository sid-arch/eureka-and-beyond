import { describe, expect, it } from "vitest";
import { checkAnswer, parseNumber } from "../worker/lib/practice";

describe("parseNumber", () => {
  it.each([
    ["3", 3], ["-2.5", -2.5], ["1/4", 0.25], ["−3/2", -1.5], ["6.02e23", 6.02e23], ["6.02×10^23", 6.02e23], ["1,250", 1250], [".5", 0.5],
  ])("parses %s", (input, expected) => expect(parseNumber(input)).toBeCloseTo(expected as number));
  it.each(["", "abc", "1/0", "2x", "--3"])("rejects %s", (input) => expect(parseNumber(input)).toBeNull());
});

describe("checkAnswer", () => {
  it("multiple choice", () => {
    const key = { choices: ["a", "b", "c"], answer: 2 };
    expect(checkAnswer("multiple_choice", key, "2").correct).toBe(true);
    expect(checkAnswer("multiple_choice", key, "0").correct).toBe(false);
    expect(checkAnswer("multiple_choice", key, "7").valid).toBe(false);
  });
  it("numeric with absolute and relative tolerance, and helpful feedback", () => {
    expect(checkAnswer("numeric", { answer: 11.49, tolerance: 0.01 }, "11.5").correct).toBe(true);
    expect(checkAnswer("numeric", { answer: 11.49, tolerance: 0.01 }, "11.6").correct).toBe(false);
    expect(checkAnswer("numeric", { answer: 1000, relative: true, tolerance: 0.01 }, "1009").correct).toBe(true);
    expect(checkAnswer("numeric", { answer: 4 }, "-4").feedback).toMatch(/sign/);
    expect(checkAnswer("numeric", { answer: 2.5 }, "250").feedback).toMatch(/power of ten/);
    expect(checkAnswer("numeric", { answer: 0.5 }, "1/2").correct).toBe(true);
  });
  it("short text ignores case and spacing", () => {
    expect(checkAnswer("short_text", { accept: ["y = 2x - 5"] }, "Y=2X−5").correct).toBe(true);
    expect(checkAnswer("short_text", { accept: ["(4,-5)"] }, "( 4 , -5 )").correct).toBe(true);
    expect(checkAnswer("short_text", { accept: ["(4,-5)"] }, "(4,5)").correct).toBe(false);
  });

  it("short text: equivalent inequality and exponent forms", () => {
    const ok = (accept: string, typed: string) => checkAnswer("short_text", { accept: [accept] }, typed).correct;
    expect(ok("x>5", "5<x")).toBe(true);
    expect(ok("x<=-4", "-4>=x")).toBe(true);
    expect(ok("x<=-4", "x ≤ −4")).toBe(true);
    expect(ok("x>=2", "2 ≤ x")).toBe(true);
    expect(ok("x^2+y^2=36", "x²+y²=36")).toBe(true);
    expect(ok("a^-2", "a⁻²")).toBe(true);
    // still wrong
    expect(ok("x>5", "x<5")).toBe(false);
    expect(ok("x>5", "5>x")).toBe(false);
    expect(ok("x<=-4", "x<-4")).toBe(false);
    expect(ok("x^2+y^2=36", "x2+y2=36")).toBe(false);
    expect(ok("-2<x<5", "5>x>-2")).toBe(false); // chains are not rewritten
    expect(checkAnswer("short_text", { accept: ["x>=-7"], exactForm: true }, "-7<=x").correct).toBe(false);
    expect(checkAnswer("short_text", { accept: ["x>=-7"], exactForm: true }, "x ≥ −7").correct).toBe(true);
  });
});

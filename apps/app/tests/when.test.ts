import { describe, expect, test } from "bun:test";
import { formatTyped, parseWhen } from "../src/lib/changelog/when";

/** Wednesday 30 December 2026, late morning. */
const now = new Date(2026, 11, 30, 11, 0);
const read = (text: string) => parseWhen(text, now)?.date;
const date = (year: number, month: number, day: number, hours = 9, minutes = 0) =>
  new Date(year, month - 1, day, hours, minutes);

describe("typed publish times", () => {
  test("weekdays are the next one, with or without a time", () => {
    expect(read("fri 3pm")).toEqual(date(2027, 1, 1, 15));
    expect(read("Friday at 3:30 PM")).toEqual(date(2027, 1, 1, 15, 30));
    expect(read("fri 3")).toEqual(date(2027, 1, 1, 15));
    expect(read("next monday")).toEqual(date(2027, 1, 4));
    expect(read("thurs 15:00")).toEqual(date(2026, 12, 31, 15));
    expect(read("wed 3pm")).toEqual(date(2026, 12, 30, 15));
    expect(read("wed 9am")).toEqual(date(2027, 1, 6));
    expect(read("next wed 3pm")).toEqual(date(2027, 1, 6, 15));
  });

  test("relative phrases", () => {
    expect(read("tomorrow")).toEqual(date(2026, 12, 31));
    expect(read("tomorrow afternoon")).toEqual(date(2026, 12, 31, 14));
    expect(read("tonight")).toEqual(date(2026, 12, 30, 18));
    expect(read("in 2 weeks")).toEqual(date(2027, 1, 13));
    expect(read("in 3 hours")).toEqual(date(2026, 12, 30, 14));
    expect(read("in a month")).toEqual(date(2027, 1, 30));
    expect(read("next week")).toEqual(date(2027, 1, 4));
    expect(read("next month")).toEqual(date(2027, 1, 1));
  });

  test("calendar dates without a year are the coming one", () => {
    expect(read("jan 12")).toEqual(date(2027, 1, 12));
    expect(read("12th January at noon")).toEqual(date(2027, 1, 12, 12));
    expect(read("jan 12 3")).toEqual(date(2027, 1, 12, 15));
    expect(read("2027-03-05 8:15")).toEqual(date(2027, 3, 5, 8, 15));
    expect(read("dec 31")).toEqual(date(2026, 12, 31));
    expect(read("dec 1")).toEqual(date(2027, 12, 1));
    expect(read("jan 5 2028 1p")).toEqual(date(2028, 1, 5, 13));
  });

  test("a time alone is today, or tomorrow once it has gone by", () => {
    expect(read("3pm")).toEqual(date(2026, 12, 30, 15));
    expect(read("9am")).toEqual(date(2026, 12, 31));
  });

  test("a named day in the past stays in the past, so the picker can say so", () => {
    expect(read("today 9am")).toEqual(date(2026, 12, 30, 9));
    expect(read("dec 30 9am")).toEqual(date(2026, 12, 30, 9));
  });

  test("anything else is not read", () => {
    for (const text of ["", "next someday", "fri maybe", "feb 30", "25:00", "13pm", "12", "jan", "in 2", "fr"]) {
      expect(parseWhen(text, now)).toBeNull();
    }
  });

  test("what is written back into the field reads as the same time", () => {
    for (const value of [date(2027, 1, 5, 15, 30), date(2028, 6, 1), date(2026, 12, 30, 23, 45), date(2026, 12, 30, 0, 5)]) {
      expect(read(formatTyped(value, now))).toEqual(value);
    }
  });
});

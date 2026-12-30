import { describe, expect, test } from "bun:test";
import {
  findMentions,
  isSettled,
  writeMention,
} from "../src/lib/changelog/mentions";

const names = ["Dark mode", "Dark mode for emails", "Single sign-on (SAML)"];
const found = (text: string) => findMentions(text, names).map((m) => m.name);

describe("requests named in a message", () => {
  test("are read from the sentence, longest name first", () => {
    expect(found("From @Dark mode for emails, then @Dark mode.")).toEqual([
      "Dark mode for emails",
      "Dark mode",
    ]);
    expect(found("@single sign-on (saml) first")).toEqual([
      "Single sign-on (SAML)",
    ]);
  });

  test("ignore half a name, a longer word and an email address", () => {
    expect(found("@Dark mod and @Dark modest and me@Dark mode")).toEqual([]);
  });

  test("leave the menu shut once the writing moves on", () => {
    const text = "@Dark mode and more";
    expect(isSettled(text, 0, text.length, names)).toBe(true);
    expect(isSettled("@Dark mode ", 0, 11, names)).toBe(true);
    // Still being typed: the longer name is within reach.
    expect(isSettled("@Dark mode f", 0, 12, names)).toBe(false);
    // Just finished typing it by hand.
    expect(isSettled("@Dark mode", 0, 10, names)).toBe(false);
    expect(isSettled("@Dar", 0, 4, names)).toBe(false);
  });

  test("replace what was typed to find them", () => {
    expect(writeMention("From @dar  today", 5, 9, "Dark mode")).toEqual({
      text: "From @Dark mode today",
      caret: 16,
    });
  });
});

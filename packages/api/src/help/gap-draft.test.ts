import { describe, expect, test } from "bun:test";
import { parseDraft } from "./gap-draft";

describe("parseDraft", () => {
  test("reads the object out of a reply with text around it", () => {
    const reply = 'Here you go:\n{"title":"Use the WordPress plugin","summary":"One line.","markdown":"Intro\\n\\n## Install"}\nDone';
    expect(parseDraft(reply)).toEqual({ title: "Use the WordPress plugin", summary: "One line.", markdown: "Intro\n\n## Install" });
  });

  test("turns down a reply missing a field or with an empty body", () => {
    expect(parseDraft('{"title":"A","summary":"B"}')).toBeNull();
    expect(parseDraft('{"title":"A","summary":"B","markdown":"  "}')).toBeNull();
    expect(parseDraft("not json")).toBeNull();
  });
});

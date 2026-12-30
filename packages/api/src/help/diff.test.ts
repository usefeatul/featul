import { describe, expect, test } from "bun:test";
import { diffStats, diffVersions } from "./diff";

const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const version = (title: string, ...blocks: unknown[]) => ({
  title,
  summary: null,
  content: { type: "doc", content: blocks },
});
const list = (...items: string[]) => ({
  type: "orderedList",
  content: items.map((text) => ({ type: "listItem", content: [paragraph(text)] })),
});
const changes = (before: ReturnType<typeof version>, after: ReturnType<typeof version>) =>
  diffVersions(before, after)
    .filter((line) => line.change !== "same")
    .map((line) => `${line.change === "added" ? "+" : "-"} ${line.text}`);

describe("article version diff", () => {
  test("shows an edited line as the old one going and the new one coming", () => {
    const before = version("Invite", paragraph("Open Members."), paragraph("Press Send."));
    const after = version("Invite", paragraph("Open the Members page."), paragraph("Press Send."));

    expect(changes(before, after)).toEqual(["- Open Members.", "+ Open the Members page."]);
  });

  test("counts a step added in the middle of a list once", () => {
    const before = version("Invite", list("Open Members", "Press Send"));
    const after = version("Invite", list("Open Members", "Pick a role", "Press Send"));

    expect(changes(before, after)).toEqual(["+ Pick a role"]);
    expect(diffStats(diffVersions(before, after))).toEqual({ added: 1, removed: 0 });
  });

  test("notices a new title", () => {
    expect(changes(version("Invite", paragraph("Hi")), version("Invite your team", paragraph("Hi")))).toEqual([
      "- Invite",
      "+ Invite your team",
    ]);
  });

  test("has nothing to compare the first version with", () => {
    expect(diffVersions(null, version("Invite", paragraph("Hi"))).every((line) => line.change !== "removed")).toBe(true);
  });
});

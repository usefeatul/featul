import { describe, expect, test } from "bun:test"
import { matchEntries } from "../src/utils/search/match"

const entries = [
  { label: "Domain", section: "Settings", keywords: "custom url dns" },
  { label: "DNS records", section: "Settings › Domain", keywords: "domain cname" },
  { label: "Changelog", keywords: "updates releases" },
  { label: "Feedback", section: "Help Center" },
  { label: "Feedback", section: "Settings" },
  { label: "New changelog entry", keywords: "create publish" },
]

const found = (query: string, limit = 10) =>
  matchEntries(entries, query, limit).map((entry) => `${entry.section ?? ""}/${entry.label}`)

describe("search window page matching", () => {
  test("a label match ranks above a section or keyword match", () => {
    expect(found("dom")).toEqual(["Settings/Domain", "Settings › Domain/DNS records"])
  })

  test("a word later in the label matches", () => {
    expect(found("chan")).toEqual(["/Changelog", "/New changelog entry"])
  })

  test("words spread across section and label match", () => {
    expect(found("help feed")).toEqual(["Help Center/Feedback"])
  })

  test("one letter only matches the start of a word", () => {
    expect(found("e")).toEqual(["/New changelog entry"])
  })

  test("nothing typed or nothing matching gives no results", () => {
    expect(found("  ")).toEqual([])
    expect(found("zzz")).toEqual([])
  })

  test("the result count is capped", () => {
    expect(found("se", 1)).toHaveLength(1)
  })
})

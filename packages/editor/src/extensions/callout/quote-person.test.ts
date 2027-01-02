import { describe, expect, test } from "bun:test";
import { initialsOf, quotePerson } from "./quote-person";

describe("quote person", () => {
	test("initials", () => {
		expect(initialsOf("Maya Ross")).toBe("MR");
		expect(initialsOf("  maya  van der ross ")).toBe("MR");
		expect(initialsOf("Cher")).toBe("C");
		expect(initialsOf("")).toBe("");
	});

	test("readers see nothing without a person, writers an empty line", () => {
		expect(quotePerson({}, false)).toBeNull();
		expect(quotePerson({ author: " ", role: 4 }, false)).toBeNull();
		expect(quotePerson({}, true)).toEqual(["footer", { class: "quote-person", contenteditable: "false", "data-empty": "" }]);
	});

	test("a role alone has no face", () => {
		expect(JSON.stringify(quotePerson({ role: "Product lead" }, false))).not.toContain("quote-face");
	});
});

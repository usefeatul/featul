/** What the picker offers, by lowlight name. */
export const CODE_LANGUAGES = [
	{ id: "bash", label: "Bash" },
	{ id: "c", label: "C" },
	{ id: "csharp", label: "C#" },
	{ id: "cpp", label: "C++" },
	{ id: "css", label: "CSS" },
	{ id: "dart", label: "Dart" },
	{ id: "diff", label: "Diff" },
	{ id: "dockerfile", label: "Docker" },
	{ id: "elixir", label: "Elixir" },
	{ id: "go", label: "Go" },
	{ id: "graphql", label: "GraphQL" },
	{ id: "html", label: "HTML" },
	{ id: "java", label: "Java" },
	{ id: "javascript", label: "JavaScript" },
	{ id: "json", label: "JSON" },
	{ id: "jsx", label: "JSX" },
	{ id: "kotlin", label: "Kotlin" },
	{ id: "lua", label: "Lua" },
	{ id: "markdown", label: "Markdown" },
	{ id: "php", label: "PHP" },
	{ id: "plaintext", label: "Plain text" },
	{ id: "powershell", label: "PowerShell" },
	{ id: "python", label: "Python" },
	{ id: "ruby", label: "Ruby" },
	{ id: "rust", label: "Rust" },
	{ id: "scss", label: "SCSS" },
	{ id: "shell", label: "Shell" },
	{ id: "sql", label: "SQL" },
	{ id: "swift", label: "Swift" },
	{ id: "tsx", label: "TSX" },
	{ id: "typescript", label: "TypeScript" },
	{ id: "xml", label: "XML" },
	{ id: "yaml", label: "YAML" },
] as const;

const ALIASES: Record<string, string> = {
	js: "javascript",
	md: "markdown",
	py: "python",
	rb: "ruby",
	rs: "rust",
	sh: "shell",
	text: "plaintext",
	ts: "typescript",
	txt: "plaintext",
	yml: "yaml",
};

export const languageId = (language: string | null | undefined) => {
	const id = language?.toLowerCase() ?? "";
	return ALIASES[id] ?? id;
};

/** A name for any language, including ones typed in markdown that the picker doesn't list. */
export function languageLabel(language: string | null | undefined) {
	const id = languageId(language);
	if (!id) return "Auto";
	return CODE_LANGUAGES.find((item) => item.id === id)?.label ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/** One number per line, for the column beside the code. */
export const lineNumbers = (code: string) =>
	Array.from({ length: code.split("\n").length }, (_, index) => index + 1).join("\n");

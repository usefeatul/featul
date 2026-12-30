import { Fragment, type ReactNode } from "react";
import { findMentions } from "@/lib/changelog/mentions";

/** The text with each "@request" it names picked out in colour. */
export function Marked({ text, names }: { text: string; names?: string[] }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const mention of names ? findMentions(text, names) : []) {
    parts.push(
      <Fragment key={mention.start}>
        {text.slice(at, mention.start)}
        {/* Colour only: a wider letter would push the caret out of line. */}
        <span className="text-primary">
          {text.slice(mention.start, mention.end)}
        </span>
      </Fragment>,
    );
    at = mention.end;
  }
  return (
    <>
      {parts}
      {text.slice(at)}
    </>
  );
}

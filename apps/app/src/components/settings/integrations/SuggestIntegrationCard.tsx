"use client";

import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

/** The last line of Integrations: a way to ask for a tool that isn't there. */
export default function SuggestIntegrationCard() {
  return (
    <p className={cn("border-t pt-4 text-[13px] leading-[18px]", notion.divider, notion.faint)}>
      Missing a tool?{" "}
      <a
        href="https://feedback.featul.com"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(notion.text, notion.link)}
      >
        Suggest one
      </a>
    </p>
  );
}

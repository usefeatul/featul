"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { getInitials } from "@/utils/user";

/** A 20px face for a member or invite row in the settings window. */
export function PlainAvatar({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = React.useState(false);
  if (src && !failed) {
    return (
      <img referrerPolicy="no-referrer"
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className="size-5 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full bg-[#37352F]/[0.08] text-[10px] font-medium dark:bg-white/[0.1]",
        notion.label,
      )}
    >
      {getInitials(name).slice(0, 1)}
    </span>
  );
}

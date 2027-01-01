"use client";

import React from "react";
import { toast } from "sonner";
import { cn } from "@featul/ui/lib/utils";
import { IdCardIcon, SnippetIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { PropertyEmpty, PropertyRow, propertyActionClass } from "../../global/properties";

type Props = {
  workspaceId?: string;
};

const mono = cn("min-w-0 truncate font-mono text-[12.5px] leading-[18px]", notion.text);

/** The Workspace ID and widget snippet rows: what you copy into your app's code. */
export default function WidgetProperties({ workspaceId }: Props) {
  const snippet = React.useMemo(() => {
    const envUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
    const appUrl =
      typeof window === "undefined"
        ? envUrl || "https://app.featul.com"
        : window.location.origin;
    return `<script>
  window.$featulq = window.$featulq || [];
  window.featul = window.featul || new Proxy({}, {
    get: (_, method) => (...args) => window.$featulq.push([method, ...args])
  });
</script>
<script async src="${appUrl}/widget/sdk/v1.js?rev=2"></script>
<script>
  featul.init("${workspaceId || "YOUR_WORKSPACE_ID"}", {
    widget: true,
    theme: "dark",
    position: "right"
  });
</script>`;
  }, [workspaceId]);

  const copy = (text: string, done: string) => {
    if (!workspaceId) return;
    navigator.clipboard.writeText(text);
    toast.success(done);
  };

  return (
    <>
      <PropertyRow
        icon={IdCardIcon}
        label="Workspace ID"
        action={
          <button
            type="button"
            onClick={() => copy(workspaceId ?? "", "Workspace ID copied")}
            disabled={!workspaceId}
            className={propertyActionClass}
          >
            Copy
          </button>
        }
      >
        {workspaceId ? <span className={mono}>{workspaceId}</span> : <PropertyEmpty />}
      </PropertyRow>
      <PropertyRow
        icon={SnippetIcon}
        label="Widget snippet"
        action={
          <button
            type="button"
            onClick={() => copy(snippet, "Widget snippet copied")}
            disabled={!workspaceId}
            className={cn(propertyActionClass, "text-[#2383E2] hover:text-[#2383E2] dark:text-[#5B9FE8] dark:hover:text-[#5B9FE8]")}
          >
            Copy
          </button>
        }
      >
        <span className={cn(mono, notion.label)} title="Paste it into your app to load the widget with your branding">
          {`<script async src="…/widget/sdk/v1.js">`}
        </span>
      </PropertyRow>
    </>
  );
}

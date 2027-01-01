"use client";

import type React from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@featul/ui/lib/utils";
import { FeatulLogoIcon } from "@/components/global/icons";
import { useWorkspaceLogo } from "@/lib/branding/store";
import { fetchWorkspaceBySlug, workspaceQueryKeys } from "@/lib/workspace/client";

/** The workspace's logo, used to mark what only its team can see. */
export default function WorkspaceMark({
  slug,
  className,
  fallback,
}: {
  slug: string;
  className?: string;
  /** Shown when the workspace has no logo, in place of the Featul mark. */
  fallback?: React.ReactNode;
}) {
  const { data } = useQuery({
    queryKey: workspaceQueryKeys.bySlug(slug),
    queryFn: () => fetchWorkspaceBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });
  const liveLogo = useWorkspaceLogo(slug);
  const logo = liveLogo ?? data?.logo ?? null;
  const size = cn("size-4 shrink-0", className);

  // Same stand-in as the sidebar for a workspace without a logo.
  if (!logo && fallback) return <>{fallback}</>;
  if (!logo) return <FeatulLogoIcon aria-hidden className={cn(size, "text-primary")} />;

  return (
    <Image
      src={logo}
      alt=""
      width={32}
      height={32}
      className={cn(size, "rounded-lg object-cover")}
      unoptimized={logo.startsWith("data:")}
    />
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@featul/ui/components/button";
import StatusScene from "@/components/global/StatusScene";

type NotFoundSceneProps = {
  defaultHref: string;
};

function useWorkspaceHref(defaultHref: string) {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/workspaces/")) {
    const slug = pathname.split("/")[2] || "";
    if (slug) return `/workspaces/${slug}`;
  }
  return defaultHref;
}

export default function NotFoundScene({ defaultHref }: NotFoundSceneProps) {
  const workspaceHref = useWorkspaceHref(defaultHref);

  return (
    <StatusScene
      illustration="notFound"
      title="Page not found"
      description="Check the address, or head back to where you were."
    >
      <Button asChild variant="default" size="lg" className="h-11 w-full sm:w-auto">
        <Link href={workspaceHref}>Go to workspace</Link>
      </Button>
      <Button asChild variant="nav" size="lg" className="h-11 w-full sm:w-auto">
        <Link href="/">Back to home</Link>
      </Button>
    </StatusScene>
  );
}

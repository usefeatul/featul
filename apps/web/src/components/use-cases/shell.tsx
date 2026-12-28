import type { ReactNode } from "react";
import { FolderSection } from "@/components/landing/folder-section";
import { UseCaseHero } from "./hero";

type UseCaseDetailShellProps = {
  title: string;
  description: string;
  badge?: string;
  children: ReactNode;
};

/** Shared layout for hand-crafted use case articles. */
export function UseCaseDetailShell({
  title,
  description,
  badge = "Use case",
  children,
}: UseCaseDetailShellProps) {
  return (
    <main className="min-h-screen overflow-x-clip">
      <UseCaseHero title={title} description={description} badge={badge} />
      <FolderSection label="Guide">{children}</FolderSection>
    </main>
  );
}

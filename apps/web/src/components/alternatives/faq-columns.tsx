import type { ReactNode } from "react";

/** Lays the shared FAQ out like the landing page: title on the left, questions on the right. */
export function FaqColumns({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start lg:gap-16 [&>div:last-child]:mt-0">
      {children}
    </div>
  );
}

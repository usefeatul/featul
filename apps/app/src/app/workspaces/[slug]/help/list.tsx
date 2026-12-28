import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { HelpCenterList } from "@/components/help/HelpCenterList";
import { helpListKey, type HelpListView } from "@/components/help/list-key";
import { HelpImportDialog } from "@/components/help/HelpImport";
import { readInitialSelectionState } from "@/lib/selection/server";
import { getHelpTreeData } from "./data";

/** Server body shared by the help center's list views. */
export async function HelpListPage({ slug, view }: { slug: string; view: HelpListView }) {
  const tree = await getHelpTreeData(slug);
  if (!tree) return notFound();
  const { initialIsSelecting, initialSelectedIds } = readInitialSelectionState(
    await cookies(),
    helpListKey(slug, view),
  );

  return (
    <section className="-mx-4 flex flex-1 flex-col bg-background pt-2 sm:-mx-8 lg:-mx-12 xl:-mx-16">
      <HelpCenterList
        workspaceSlug={slug}
        view={view}
        initialTree={tree}
        initialIsSelecting={initialIsSelecting}
        initialSelectedIds={initialSelectedIds}
      />
      <HelpImportDialog workspaceSlug={slug} />
    </section>
  );
}

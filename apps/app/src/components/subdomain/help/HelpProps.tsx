import type { HelpArticleAuthor } from "@featul/api/help/queries";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import RoleBadge from "@/components/global/RoleBadge";
import { notion } from "@/components/requests/page/notion";
import { getInitials } from "@/utils/user";

/** One Notion property row: an icon and label, then its value. */
export function HelpProp({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center">
      <dt className={cn("flex w-32 shrink-0 items-center gap-2 text-sm leading-[18px] sm:w-[140px]", notion.label)}>
        <span aria-hidden className={cn("flex [&_svg]:size-4", notion.icon)}>
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </dt>
      <dd className={cn("m-0 flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 py-1 text-sm leading-[18px]", notion.text)}>
        {children}
      </dd>
    </div>
  );
}

/** Everyone who wrote it: up to three faces, then their names. */
export function HelpAuthors({ authors }: { authors: HelpArticleAuthor[] }) {
  const names = authors.map((author) => author.name || "Team");
  const listed =
    names.length > 3
      ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} others`
      : names.length > 1
        ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
        : (names[0] ?? "Team");

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span className="flex shrink-0 -space-x-1.5">
        {authors.slice(0, 3).map((author) => (
          <Avatar key={author.id} className="relative size-5 overflow-visible rounded-[999px] ring-2 ring-background">
            <AvatarImage src={author.image || undefined} alt="" />
            <AvatarFallback className="bg-muted text-[9px] text-muted-foreground">{getInitials(author.name || "Team")}</AvatarFallback>
            {/* A badge on overlapping faces would cover the next one. */}
            {authors.length === 1 ? (
              <RoleBadge role={author.role} isOwner={author.isOwner} isFeatul={author.isFeatul} className="bg-background" />
            ) : null}
          </Avatar>
        ))}
      </span>
      <span className="truncate">{listed}</span>
    </span>
  );
}

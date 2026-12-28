import type { ReactNode } from "react";
import { ChevronDown, ChevronUp, ListFilter, MessageCircle, Search } from "lucide-react";
import { cn } from "@featul/ui/lib/utils";

/**
 * The product drawn at phone size. The desktop screenshots shrink to unreadable text on small
 * screens, so below `md` these stand in for them.
 */
export type PhoneSceneName = "feedback" | "roadmap" | "changelog" | "help";

const dots = {
  Pending: "bg-[#9AA0A8]",
  Review: "bg-[#A855F7]",
  Planned: "bg-[#F0A52B]",
  Progress: "bg-[#60A5FA]",
};

type Status = keyof typeof dots;

function Header({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4">
      <p className="flex items-center gap-2 text-[15px] font-semibold text-[#202020]">
        {title}
        <span className="flex items-center gap-1 font-normal text-[#77756E]">
          {detail}
          <ChevronDown className="size-3.5" />
        </span>
      </p>
      <span className="flex gap-3.5 text-[#8D8B84]">
        <ListFilter className="size-4" />
        <Search className="size-4" />
      </span>
    </div>
  );
}

function Votes({ count, voted }: { count: number; voted?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-8 w-13 shrink-0 items-center justify-center gap-1 rounded-lg border text-[13px] font-semibold",
        voted ? "border-[#2F6FB8] bg-[#3B7FCB] text-white" : "border-[#E2E0DA] bg-white text-[#4A4944]",
      )}
    >
      <ChevronUp className="size-3.5" />
      {count}
    </span>
  );
}

const requests: { title: string; status: Status; comments: number; date: string; votes: number; voted?: boolean }[] = [
  { title: "Notifications fail to load on slow connections", status: "Planned", comments: 1, date: "Sep 16", votes: 46, voted: true },
  { title: "Improve accessibility of team invitations", status: "Review", comments: 0, date: "Sep 5", votes: 42, voted: true },
  { title: "Add an onboarding walkthrough for changelog", status: "Planned", comments: 1, date: "Sep 6", votes: 34, voted: true },
  { title: "Changelog loses its state after refreshing", status: "Pending", comments: 2, date: "Jun 11", votes: 27 },
  { title: "Add keyboard shortcuts for data export", status: "Review", comments: 4, date: "Apr 29", votes: 10 },
];

function Inbox() {
  return (
    <>
      <Header title="Requests" detail="All" />
      <ul className="px-2 pb-2">
        {requests.map((request, index) => (
          <li key={request.title} className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2.5", index === 0 && "bg-[#F0EEE9]")}>
            <span className={cn("size-2.5 shrink-0 rounded-full", dots[request.status])} />
            <span className="min-w-0 grow">
              <span className="line-clamp-2 text-sm font-medium leading-5 text-[#202020]">{request.title}</span>
              <span className="mt-0.5 flex items-center gap-2 text-xs text-[#77756E]">
                {request.status}
                <span className="flex items-center gap-1">
                  <MessageCircle className="size-3" />
                  {request.comments}
                </span>
                {request.date}
              </span>
            </span>
            <Votes count={request.votes} voted={request.voted} />
          </li>
        ))}
      </ul>
    </>
  );
}

const columns: { status: Status; count: number; cards: { title: string; tag: string; votes: number }[] }[] = [
  {
    status: "Planned",
    count: 40,
    cards: [
      { title: "Allow saved preferences for API access", tag: "Features", votes: 11 },
      { title: "API access fails to load on slow connections", tag: "Bugs", votes: 17 },
    ],
  },
  { status: "Review", count: 37, cards: [{ title: "Improve accessibility of webhooks", tag: "Features", votes: 32 }] },
  { status: "Pending", count: 42, cards: [{ title: "Mobile navigation overlaps content", tag: "Bugs", votes: 41 }] },
];

function Roadmap() {
  return (
    <>
      <Header title="Roadmap" detail="Public" />
      <div className="flex flex-col gap-2.5 px-3 pb-3 pt-1">
        {columns.map((column) => (
          <div key={column.status} className="rounded-xl bg-[#F1EFEA] p-2">
            <p className="flex items-center gap-2 px-1.5 pb-2 pt-0.5 text-[13px] font-semibold text-[#202020]">
              <span className={cn("size-2.5 rounded-full", dots[column.status])} />
              {column.status}
              <span className="ml-auto text-xs font-normal text-[#77756E]">{column.count}</span>
            </p>
            <ul className="flex flex-col gap-2">
              {column.cards.map((card) => (
                <li key={card.title} className="flex items-center gap-3 rounded-lg border border-[#E7E5DF] bg-white px-3 py-2.5">
                  <span className="min-w-0 grow">
                    <span className="block text-sm font-medium leading-5 text-[#202020]">{card.title}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-xs text-[#77756E]">
                      <span className="size-1.5 rounded-full bg-[#3B7FCB]" />
                      {card.tag}
                    </span>
                  </span>
                  <Votes count={card.votes} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 rounded-md bg-[#F0EEE9] px-2.5 py-1 text-xs font-medium text-[#55534D]">
      <span className="size-1.5 rounded-full bg-[#77756E]" />
      {children}
    </span>
  );
}

function Changelog() {
  return (
    <div className="p-4">
      <p className="flex items-center justify-between gap-3 text-[15px] font-semibold text-[#202020]">
        Changelog
        <span className="flex items-center gap-1.5 rounded-lg border border-[#E2E0DA] bg-white px-2.5 py-1 text-xs font-medium text-[#4A4944]">
          Published Oct 1
          <span className="size-1.5 rounded-full bg-[#2FBF6B]" />
        </span>
      </p>
      <div className="mt-3 flex h-32 flex-col justify-end gap-1.5 rounded-xl bg-linear-to-br from-[#2F7BD8] to-[#0B1E40] p-4">
        <p className="text-lg font-semibold leading-6 text-white">Close the loop with every voter</p>
        <p className="text-xs text-[#BFDEFF]">Board, roadmap and changelog</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip>Design</Chip>
        <Chip>Guide</Chip>
        <Chip>Support</Chip>
      </div>
      <p className="mt-3 text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#202020]">
        The best customer feedback tool for a SaaS team
      </p>
      <p className="mt-2 text-sm leading-6 text-[#55534D]">
        It turns requests into shipped work without becoming a second product to operate. Most
        vendors collect votes. Fewer close the loop.
      </p>
    </div>
  );
}

function Help() {
  return (
    <div className="p-4">
      <p className="text-xs text-[#77756E]">Help / Branding &amp; domains</p>
      <p className="mt-2 text-[21px] font-semibold leading-7 tracking-[-0.01em] text-[#202020]">
        Set up a custom domain
      </p>
      <p className="mt-1.5 text-sm leading-6 text-[#55534D]">
        Serve your portal from your own domain using two DNS records.
      </p>
      <p className="mt-4 text-[15px] font-semibold text-[#202020]">Step 1: Add the domain</p>
      <p className="mt-1 text-sm leading-6 text-[#55534D]">
        Go to <strong>Settings → Domain</strong>, enter the full URL and select <strong>Add domain</strong>.
      </p>
      <p className="mt-4 text-[15px] font-semibold text-[#202020]">Step 2: Create the DNS records</p>
      <div className="mt-2 overflow-clip rounded-lg border border-[#E7E5DF] bg-white text-[13px]">
        {[
          ["Type", "Name"],
          ["CNAME", "feedback"],
          ["TXT", "_acme-challenge"],
        ].map(([type, name], index) => (
          <p key={type} className={cn("grid grid-cols-[5rem_1fr] px-3 py-2", index ? "border-t border-[#E7E5DF] text-[#4A4944]" : "bg-[#F6F5F1] font-semibold text-[#202020]")}>
            <span>{type}</span>
            <span>{name}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

const scenes = { feedback: Inbox, roadmap: Roadmap, changelog: Changelog, help: Help };

export function PhoneScene({ name, label, className }: { name: PhoneSceneName; label: string; className?: string }) {
  const Scene = scenes[name];
  return (
    <div role="img" aria-label={label} className={cn("w-full bg-[#FCFCFA] text-left", className)}>
      <Scene />
    </div>
  );
}

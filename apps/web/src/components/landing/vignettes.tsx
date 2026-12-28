/**
 * The small product scenes at the top of each feature card. Illustrative only, so they are
 * hidden from assistive technology; the card's title and body carry the meaning.
 */
import { GitHubIcon } from "@featul/ui/icons/github";
import { cn } from "@featul/ui/lib/utils";

const skyRow = "border border-[#C9DDF6] bg-white [box-shadow:#1437691F_0_1px_2px,#14376947_0_8px_16px_-6px]";
const skyDark = "border border-[#04102A] bg-[#0B1E40] [box-shadow:#FFFFFF2E_0_1px_0_inset,#14376966_0_8px_16px_-6px]";
const apricotRow = "border border-[#F3CBB0] bg-white [box-shadow:#6E2D0A1F_0_1px_2px,#6E2D0A47_0_8px_16px_-6px]";
const mintRow = "border border-[#B5E2CC] bg-white [box-shadow:#064B301F_0_1px_2px,#064B3047_0_8px_16px_-6px]";
const lilacRow = "border border-[#D3CAF6] bg-white [box-shadow:#2D1E6E1F_0_1px_2px,#2D1E6E47_0_8px_16px_-6px]";
const lilacDark = "border border-[#170C40] bg-[#1F1450] [box-shadow:#FFFFFF2E_0_1px_0_inset,#2D1E6E66_0_8px_16px_-6px]";

function WidgetScene() {
  return (
    <>
      <div className={cn("flex h-13.5 items-center justify-between gap-3 rounded-xl pl-4 pr-2", skyRow)}>
        <span className="truncate text-[15px] text-[#66707F]">What’s on your mind?</span>
        <span className="flex h-9.5 items-center rounded-lg bg-[#2F7BD8] px-4.5 text-sm font-semibold text-white">Post</span>
      </div>
      <div className={cn("flex h-8.5 items-center self-start rounded-[9px] pl-3 pr-3.5", skyDark)}>
        <span className="font-[family-name:var(--font-geist-mono)] text-[13px] text-[#C8E0FF]">One snippet to install</span>
      </div>
    </>
  );
}

function DuplicateScene() {
  return (
    <>
      <div className={cn("flex h-11.5 items-center gap-2.5 rounded-xl pl-4", skyDark)}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <span className="text-[15px] text-white">dark theme</span>
      </div>
      <div className={cn("ml-6 flex h-14.5 items-center justify-between rounded-xl pl-4 pr-2.5", skyRow)}>
        <span className="text-[15px] font-semibold text-[#0B1E40]">Dark mode</span>
        <span className="flex h-9.5 items-center gap-2 rounded-lg bg-[#2F7BD8] px-3.5">
          <svg width="11" height="8" viewBox="0 0 12 8" fill="none">
            <path d="M1 7l5-5 5 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-sm font-semibold text-white">214</span>
        </span>
      </div>
    </>
  );
}

function GuestScene() {
  return (
    <>
      <div className={cn("flex h-14.5 items-center justify-between rounded-xl px-4", skyRow)}>
        <span className="text-[15px] font-semibold text-[#0B1E40]">Allow guest posts</span>
        <span className="flex h-6.5 w-11 justify-end rounded-full bg-[#2E9D5B] p-0.75">
          <span className="size-5 rounded-full bg-white" />
        </span>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="flex size-8.5 items-center justify-center rounded-full bg-[#FFC6A1] text-[13px] font-bold text-[#3A1705]">G</span>
        <span className="text-[15px] font-medium text-[#24406B]">A guest just upvoted</span>
      </div>
    </>
  );
}

function StatusScene() {
  const statuses = [
    ["Pending", "bg-[#9AA0A8]"],
    ["Review", "bg-[#A855F7]"],
    ["Planned", "bg-[#F0A52B]"],
    ["Progress", ""],
    ["Completed", "bg-[#2FBF6B]"],
  ] as const;

  return (
    <div className="flex flex-wrap content-center gap-2.5">
      {statuses.map(([label, dot]) => (
        <span
          key={label}
          className={cn(
            "flex h-9.5 items-center gap-2 rounded-[10px] pl-3.5 pr-4",
            dot ? apricotRow : "border border-[#1F62B6] bg-[#2F7BD8] [box-shadow:#FFFFFF4D_0_1px_0_inset,#1F62B680_0_8px_16px_-6px]",
          )}
        >
          <span className={cn("size-[9px] rounded-full", dot || "bg-white")} />
          <span className={cn("text-[15px]", dot ? "font-medium text-[#202020]" : "font-semibold text-white")}>{label}</span>
        </span>
      ))}
    </div>
  );
}

function MergeScene() {
  return (
    <>
      {[
        ["Night mode please", "+38"],
        ["Dark theme?", "+17"],
      ].map(([title, votes]) => (
        <div key={title} className="flex h-10 items-center justify-between rounded-[10px] border border-dashed border-[#E0A883] px-3.5">
          <span className="text-sm text-[#8A5A3C] line-through">{title}</span>
          <span className="text-[13px] text-[#8A5A3C]">{votes}</span>
        </div>
      ))}
      <div className={cn("flex h-13 items-center justify-between rounded-xl px-3.5", apricotRow)}>
        <span className="text-[15px] font-semibold text-[#202020]">Dark mode</span>
        <span className="text-sm font-bold text-[#2F7BD8]">269 votes</span>
      </div>
    </>
  );
}

function NoteScene() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#F1DD97] bg-[#FFF6D6] p-4 [box-shadow:#6E2D0A1F_0_1px_2px,#6E2D0A47_0_8px_16px_-6px]">
      <span className="flex items-center gap-2">
        <svg width="13" height="13" viewBox="0 0 16 16">
          <path d="M4 7V5a4 4 0 0 1 8 0v2M3 7h10v7H3z" fill="none" stroke="#6B5200" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        <span className="text-[13px] font-semibold text-[#6B5200]">Internal note</span>
      </span>
      <span className="text-[15px] leading-5.5 text-[#2A2100]">
        <span className="font-semibold text-[#1F5E9F]">@sam</span> three big accounts want this. Can it make the next cycle?
      </span>
    </div>
  );
}

function NotifyScene() {
  return (
    <div className={cn("flex flex-col gap-2.5 rounded-xl p-4.5", mintRow)}>
      <span className="flex justify-between text-[13px]">
        <span className="font-semibold text-[#06301F]">Eastwind</span>
        <span className="text-[#6B7A73]">just now</span>
      </span>
      <span className="text-base font-semibold text-[#111]">Dark mode is now live 🎉</span>
      <span className="text-sm leading-5 text-[#4D5A54]">You voted for it, so we wanted you to be first to know.</span>
    </div>
  );
}

function GitHubScene() {
  return (
    <>
      <div className={cn("flex h-14 items-center gap-3 rounded-xl px-3.5", mintRow)}>
        <GitHubIcon size={22} className="shrink-0 text-[#181717]" />
        <span className="grow truncate text-[15px] font-medium text-[#111]">#812 Dark mode</span>
        <span className="flex h-6 items-center rounded-full bg-[#8250DF] px-2.5 text-xs font-semibold text-white">Closed</span>
      </div>
      <svg className="self-center" width="16" height="18" viewBox="0 0 16 18" fill="none">
        <path d="M8 1v15M3 11l5 5 5-5" stroke="#06301F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className={cn("flex h-14 items-center gap-3 rounded-xl px-3.5", mintRow)}>
        <span className="size-3 rounded-full bg-[#2FBF6B]" />
        <span className="grow text-[15px] font-medium text-[#111]">Dark mode</span>
        <span className="text-sm font-semibold text-[#1D7A46]">Completed</span>
      </div>
    </>
  );
}

function ApiScene() {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[#04241A] bg-[#06301F] p-4.5 font-[family-name:var(--font-geist-mono)] text-[13px] leading-4 [box-shadow:#FFFFFF24_0_1px_0_inset,#064B3066_0_8px_16px_-6px]">
      <span className="text-[#8FE3B8]">GET api.featul.com</span>
      <pre className="font-[inherit] text-[#E6FFF3]">{'{\n  "title": "Dark mode",\n  "status": "published"\n}'}</pre>
    </div>
  );
}

function AskScene() {
  return (
    <>
      <div className={cn("self-end rounded-[14px] px-4 py-2.75", lilacDark)}>
        <span className="text-sm text-white">Can I use my own domain?</span>
      </div>
      <div className={cn("flex w-67.5 max-w-full flex-col gap-2 rounded-[14px] p-4", lilacRow)}>
        <span className="text-sm leading-5 text-[#202020]">Yes. Add it under Settings, then create two DNS records.</span>
        <span className="text-[13px] font-semibold text-[#2F7BD8]">Set up a custom domain →</span>
      </div>
    </>
  );
}

function GapScene() {
  return (
    <>
      <div className={cn("flex h-11.5 items-center justify-between rounded-xl px-4", lilacDark)}>
        <span className="text-[15px] text-white">export to csv</span>
        <span className="text-[13px] text-[#B9AEF0]">No results</span>
      </div>
      <div className={cn("ml-6 flex h-14.5 items-center justify-between gap-2 rounded-xl pl-4 pr-3", lilacRow)}>
        <span className="truncate text-sm font-semibold text-[#202020]">Exporting your data</span>
        <span className="flex h-6.5 items-center rounded-[7px] bg-[#FFF0C2] px-2.5 text-[13px] font-semibold text-[#6B5200]">Draft</span>
      </div>
    </>
  );
}

function WidgetHelpScene() {
  return (
    <div className="flex flex-col overflow-clip rounded-[14px] border border-[#0A0A0A] bg-[#1C1C1C] [box-shadow:#FFFFFF1F_0_1px_0_inset,#2D1E6E73_0_8px_16px_-6px]">
      <div className="flex flex-col gap-2 p-4">
        <span className="text-[13px] font-semibold text-[#7FB6F5]">Popular articles</span>
        <span className="text-sm text-[#F0F0F0]">Set up a custom domain</span>
        <span className="text-sm text-[#F0F0F0]">Install the widget</span>
      </div>
      <div className="flex justify-around border-t border-[#333] py-2.5 text-xs text-[#9A9A9A]">
        <span>Home</span>
        <span>Feedback</span>
        <span className="font-semibold text-[#7FB6F5]">Help</span>
        <span>Updates</span>
      </div>
    </div>
  );
}

export const vignettes = {
  feedback: [WidgetScene, DuplicateScene, GuestScene],
  roadmap: [StatusScene, MergeScene, NoteScene],
  changelog: [NotifyScene, GitHubScene, ApiScene],
  help: [AskScene, GapScene, WidgetHelpScene],
} as const;

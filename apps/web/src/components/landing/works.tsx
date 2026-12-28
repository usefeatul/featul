import Link from "next/link";
import { CannyIcon } from "@featul/ui/icons/canny";
import { DiscordIcon } from "@featul/ui/icons/discord";
import { GitHubIcon } from "@featul/ui/icons/github";
import { NoltIcon } from "@featul/ui/icons/nolt";
import { NotraIcon } from "@featul/ui/icons/notra";
import { SlackIcon } from "@featul/ui/icons/slack";
import { cn } from "@featul/ui/lib/utils";
import { landingWorks } from "@/data/landing";
import { CopyButton } from "./copy-button";
import { columnClass, focusRingClass } from "./shared";
import { TabIcon } from "./tab-icon";

const icons = {
  slack: <SlackIcon size={26} />,
  discord: <DiscordIcon size={26} />,
  github: <GitHubIcon size={26} className="text-[#181717]" />,
  notra: <NotraIcon size={26} />,
  canny: <CannyIcon size={44} />,
  nolt: <NoltIcon size={44} />,
};

const glassClass =
  "border-[1.5px] border-[#96B9FF42] bg-white/7 [box-shadow:#FFFFFF1A_0_1.5px_0_inset,#00000040_0_2px_4px,#00000099_0_18px_32px_-14px]";

export function LandingWorks() {
  const { mcp } = landingWorks;

  return (
    <section className="relative pb-24 pt-10 sm:pb-27.5 sm:pt-14">
      <div className={cn(columnClass, "flex flex-col items-center gap-6")}>
        <h2 className="text-center text-base text-[#B7C7E4]">{landingWorks.title}</h2>

        <ul className="grid w-full grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
          {landingWorks.items.map((item) => (
            <li key={item.slug} className="flex">
              <Link
                href={item.href}
                className={cn("group flex grow flex-col justify-between gap-3 rounded-2xl p-3 sm:gap-7 sm:p-5 transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white motion-reduce:transform-none", glassClass, focusRingClass)}
              >
                <span className="flex size-11 items-center justify-center overflow-clip rounded-xl bg-white [box-shadow:#FFFFFF59_0_0_0_1px,#0000008C_0_8px_16px_-6px] group-hover:[box-shadow:#0B1E401F_0_0_0_1px,#0B1E4040_0_8px_16px_-6px]">
                  {icons[item.slug]}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-[15px] font-semibold leading-5 text-white sm:text-[17px] sm:leading-5.5 group-hover:text-[#0B1E40]">{item.name}</span>
                  <span className="hidden text-sm leading-4.5 text-[#B7C7E4] sm:block group-hover:text-[#4A5670]">{item.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div
          id="claude"
          className={cn("flex w-full scroll-mt-24 flex-col gap-4 rounded-[18px] p-4 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:py-0 lg:pl-6 lg:pr-3", glassClass)}
        >
          <Link href={mcp.href} className={cn("flex items-center gap-3.5 rounded-lg", focusRingClass)}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-[#C69216] bg-[#FFD86B] text-[#2A1D00]">
              <TabIcon name="spark" />
            </span>
            <span className="font-[family-name:var(--font-bricolage)] text-xl font-semibold tracking-tight text-white [font-variation-settings:'wdth'_88] sm:text-2xl">
              {mcp.title}
            </span>
          </Link>
          <div className="flex h-14 min-w-0 items-center justify-between gap-6 rounded-xl border border-[#96B9FF38] bg-[#06142C] pl-4 pr-1.5 sm:pl-5">
            <code className="truncate font-[family-name:var(--font-geist-mono)] text-[13px] text-[#C8D6EE] sm:text-[15px]">
              {mcp.url}
            </code>
            <CopyButton value={mcp.url} />
          </div>
        </div>
      </div>
    </section>
  );
}

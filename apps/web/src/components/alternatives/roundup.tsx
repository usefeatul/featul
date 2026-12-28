import { CardGrid, cellBodyClass, cellClass, cellTextClass, cellTitleClass } from "@/components/landing/card-grid";
import Link from "next/link"
import { FolderSection } from "@/components/landing/folder-section"
import { AUTH_SIGN_IN_URL } from "@/config/auth"
import {
  ROUNDUP_CRITERIA,
  ROUNDUP_PICKS,
  ROUNDUP_TOOLS,
  ROUNDUP_UPDATED_LABEL,
  ROUNDUP_YEAR,
} from "@/config/alternatives-roundup"
import { cn } from "@featul/ui/lib/utils"
import { ComparisonTable } from "./table"
import {
  leadClass,
  SectionHeading,
  textLinkClass,
  } from "./section"

/** A centred column on wide screens, a "label ... value" line on small ones. */
const stackedCellClass =
  "text-center max-lg:flex max-lg:justify-between max-lg:gap-4 max-lg:text-right max-lg:before:text-left max-lg:before:font-medium max-lg:before:text-foreground max-lg:before:content-[attr(data-label)]"

export function AlternativesRoundup() {
  return (
    <>
      <FolderSection
        label="Compared"
        data-component="AlternativesRoundup"
        contentClassName="flex flex-col gap-8 sm:gap-10"
      >
        <SectionHeading
          title={<>What are the best Featurebase alternatives in {ROUNDUP_YEAR}?</>}
          lead="Featul, Canny, Frill, and UserJot. Featul if you want open source and EU hosting. Canny if you need the biggest integration catalog. Featurebase if the help center is already your system of record."
        />

        <div className="flex flex-col gap-4">
          <ComparisonTable
            caption={`Best Featurebase and Canny alternatives compared, ${ROUNDUP_UPDATED_LABEL}`}
            title="Alternatives compared"
            action={
              <span className="text-xs font-medium text-muted-foreground">
                Updated {ROUNDUP_UPDATED_LABEL}
              </span>
            }
            // Seven columns don't fit a small screen, so each tool becomes its own block there.
            className="lg:min-w-[56rem] max-lg:block max-lg:[&_thead]:hidden max-lg:[&_tbody]:block max-lg:[&_tbody_tr]:block max-lg:[&_tbody_tr]:py-3 max-lg:[&_tbody_tr:first-child]:border-t-0 max-lg:[&_tbody_th]:block max-lg:[&_tbody_th]:py-1 max-lg:[&_td]:py-1"
          >
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">Best for</th>
                <th scope="col">Pricing</th>
                <th scope="col" className="text-center">Open source</th>
                <th scope="col" className="text-center">Self-host</th>
                <th scope="col" className="text-center">EU hosting</th>
                <th scope="col" className="text-center">Roadmap + changelog</th>
              </tr>
            </thead>
            <tbody>
              {ROUNDUP_TOOLS.map((tool) => (
                <tr key={tool.name}>
                  <th scope="row" className="whitespace-nowrap !align-top">
                    <Link
                      href={tool.href}
                      className={cn(
                        "underline-offset-4 hover:underline",
                        tool.highlight && "text-primary",
                      )}
                    >
                      {tool.name}
                    </Link>
                  </th>
                  <td className="max-lg:block lg:min-w-[14rem]">{tool.bestFor}</td>
                  <td data-label="Pricing" className={stackedCellClass}>{tool.pricing}</td>
                  <td data-label="Open source" className={stackedCellClass}>{tool.openSource}</td>
                  <td data-label="Self-host" className={stackedCellClass}>{tool.selfHost}</td>
                  <td data-label="EU hosting" className={stackedCellClass}>{tool.euHosting}</td>
                  <td data-label="Roadmap + changelog" className={stackedCellClass}>{tool.roadmapChangelog}</td>
                </tr>
              ))}
            </tbody>
          </ComparisonTable>

          <p className="px-1 text-xs leading-6 text-muted-foreground">
            As of {ROUNDUP_UPDATED_LABEL}. Featul Starter is £18 per workspace per
            month. Check live vendor pages before you buy.
          </p>
        </div>

        <CardGrid>
          {ROUNDUP_CRITERIA.map((item) => (
            <li key={item.title} className={cellClass}>
              <div className={cellBodyClass}>
                <h3 className={cellTitleClass}>{item.title}</h3>
                <p className={cellTextClass}>{item.body}</p>
              </div>
            </li>
          ))}
        </CardGrid>
      </FolderSection>

      <FolderSection
        label="Best picks"
        surface="lilac"
        contentClassName="flex flex-col gap-8 sm:gap-10"
      >
        <SectionHeading
          title="Which tool is the best X for Y?"
          lead="Pick by job, not by brand. Featul is in this list when it actually fits."
        />
        <CardGrid cols={2}>
          {ROUNDUP_PICKS.map((pick) => (
            <li key={pick.title} className={cellClass}>
              <article className={cellBodyClass}>
                <h3 className={cellTitleClass}>{pick.title}</h3>
                <p className={cellTextClass}>{pick.body}</p>
              </article>
            </li>
          ))}
        </CardGrid>

        <p className={leadClass}>
          Ready to try the open source option?{" "}
          <Link
            href={AUTH_SIGN_IN_URL}
            className={textLinkClass}
            data-sln-event="cta: alternatives roundup try featul clicked"
          >
            Start a Featul workspace free
          </Link>
          , or open the{" "}
          <Link href="/alternatives/featurebase" className={textLinkClass}>
            Featurebase
          </Link>{" "}
          and{" "}
          <Link href="/alternatives/canny" className={textLinkClass}>
            Canny
          </Link>{" "}
          pages.
        </p>
      </FolderSection>
    </>
  )
}

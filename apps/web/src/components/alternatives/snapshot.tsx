import { FolderSection } from "@/components/landing/folder-section";
import {
  ALTERNATIVES_UPDATED_LABEL,
  type Alternative,
} from "@/config/alternatives";
import type { FeatureSupport } from "@/config/alternatives";
import { StatusIcon } from "./icon";
import { SectionHeading } from "./section";
import { ComparisonStatusHeader, ComparisonTable } from "./table";

const VALUE_COLUMN_CLASS = "w-[36%]";

function leadingStatus(text: string): FeatureSupport | null {
  const value = text.trim();
  if (/^yes\b/i.test(value)) return true;
  if (/^partial\b/i.test(value)) return "partial";
  if (/^no\b/i.test(value)) return false;
  return null;
}

function SnapshotValue({ text }: { text: string }) {
  const status = leadingStatus(text);
  if (status == null) return text;

  return (
    <span className="inline-flex items-start gap-2">
      <span className="mt-0.5 shrink-0">
        <StatusIcon value={status} />
      </span>
      <span>{text}</span>
    </span>
  );
}

export default function Snapshot({ alt }: { alt: Alternative }) {
  if (!alt.snapshot?.length) return null;

  return (
    <FolderSection label="At a glance" surface="lilac" data-component="AlternativeSnapshot" contentClassName="flex flex-col gap-8 sm:gap-10">
      <SectionHeading
        title={<>How do Featul and {alt.name} compare at a glance?</>}
        lead={
          alt.snapshotLead ??
          `${alt.name} and Featul both collect product feedback. Pricing, hosting, and whether roadmap and changelog live in the same product.`
        }
      />
      <ComparisonTable
        caption={`${alt.name} vs Featul comparison as of ${ALTERNATIVES_UPDATED_LABEL}`}
        title="At a glance"
        action={
          <span className="text-xs font-medium text-muted-foreground">
            Updated {ALTERNATIVES_UPDATED_LABEL}
          </span>
        }
        // On phones each row stacks: the question, then the two answers side by side.
        className="sm:min-w-[36rem] max-sm:block max-sm:[&_thead]:block max-sm:[&_tbody]:block max-sm:[&_tr]:grid max-sm:[&_tr]:grid-cols-2 max-sm:[&_thead_th:first-child]:hidden max-sm:[&_thead_th]:w-auto max-sm:[&_tbody_th]:col-span-2 max-sm:[&_tbody_th]:pb-0 max-sm:[&_td]:px-4 max-sm:[&_th]:px-4"
      >
        <thead>
          <tr>
            <th scope="col">Criteria</th>
            <th scope="col" className={VALUE_COLUMN_CLASS}>
              <ComparisonStatusHeader
                name={alt.name}
                href={alt.website}
                slug={alt.slug}
                layout="inline"
              />
            </th>
            <th scope="col" className={VALUE_COLUMN_CLASS}>
              <ComparisonStatusHeader
                name="Featul"
                href="/"
                featured
                layout="inline"
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {alt.snapshot.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="!align-top">
                {row.label}
              </th>
              <td>
                <SnapshotValue text={row.competitor} />
              </td>
              <td>
                <SnapshotValue text={row.featul} />
              </td>
            </tr>
          ))}
        </tbody>
      </ComparisonTable>
    </FolderSection>
  );
}

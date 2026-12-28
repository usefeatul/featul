import { FolderSection } from "@/components/landing/folder-section";
import type { Alternative } from "@/config/alternatives";
import {
  ComparisonStatusCell,
  ComparisonStatusHeader,
  ComparisonTable,
  STATUS_COLUMN_CLASS,
} from "./table";
import { StatusIcon } from "./icon";
import { SectionHeading } from "./section";

export default function Compare({ alt }: { alt: Alternative }) {
  return (
    <FolderSection label="Features" surface="cream" data-component="Compare" contentClassName="flex flex-col gap-8 sm:gap-10">
      <SectionHeading
        title={<>How do Featul and {alt.name} compare on features?</>}
        lead={<>Where {alt.name} and Featul match, and where they do not.</>}
      />
      <ComparisonTable
        caption={`${alt.name} vs Featul feature comparison`}
        title="Features"
        action={<StatusLegend />}
      >
        <thead>
          <tr>
            <th scope="col">Feature</th>
            <th scope="col" className={STATUS_COLUMN_CLASS}>
              <ComparisonStatusHeader
                name={alt.name}
                href={alt.website}
                slug={alt.slug}
              />
            </th>
            <th scope="col" className={STATUS_COLUMN_CLASS}>
              <ComparisonStatusHeader name="Featul" href="/" featured />
            </th>
          </tr>
        </thead>
        <tbody>
          {alt.features.map((f) => (
            <tr key={f.key}>
              <td>
                <div className="font-semibold text-foreground">{f.label}</div>
                {f.description ? (
                  <p className="mt-1 max-w-xl text-xs leading-5 sm:text-sm sm:leading-6">
                    {f.description}
                  </p>
                ) : null}
              </td>
              <td className={`${STATUS_COLUMN_CLASS} !align-middle`}>
                <ComparisonStatusCell value={f.competitor} />
              </td>
              <td className={`${STATUS_COLUMN_CLASS} !align-middle`}>
                <ComparisonStatusCell value={f.Featul} />
              </td>
            </tr>
          ))}
        </tbody>
      </ComparisonTable>
    </FolderSection>
  );
}

function StatusLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
      <li className="inline-flex items-center gap-1.5">
        <StatusIcon value={true} />
        Included
      </li>
      <li className="inline-flex items-center gap-1.5">
        <StatusIcon value="partial" />
        Limited or extra setup
      </li>
      <li className="inline-flex items-center gap-1.5">
        <StatusIcon value={false} />
        Not available
      </li>
    </ul>
  );
}

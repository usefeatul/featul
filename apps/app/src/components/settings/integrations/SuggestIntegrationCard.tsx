"use client";

import { Button } from "@featul/ui/components/button";
import SectionCard from "../global/SectionCard";
import SettingRow from "../global/row";

export default function SuggestIntegrationCard() {
  return (
    <SectionCard title="Suggest">
      <SettingRow label="Missing a connection?" description="Tell us which tool would make your feedback workflow better.">
        <Button asChild variant="outline">
          <a href="https://feedback.featul.com" target="_blank" rel="noopener noreferrer">
            Suggest integration
          </a>
        </Button>
      </SettingRow>
    </SectionCard>
  );
}

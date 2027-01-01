"use client";

import { Switch } from "@featul/ui/components/switch";
import { useHelpSettings } from "@/hooks/useHelpSettings";
import SectionCard from "../global/SectionCard";
import SettingRow from "../global/row";
import { useSettingsPlain } from "../global/plain";

/** Settings → Help Center: one switch for the public Help tab and the sidebar section. */
export default function HelpVisibility({ slug }: { slug: string }) {
  const { data, isVisible, setVisible } = useHelpSettings(slug);
  const plain = useSettingsPlain();

  if (plain) {
    return (
      <SectionCard title="Visibility">
        <SettingRow
          label="Public help center"
          description="Show the help center on your public site and in your sidebar."
        >
          <Switch
            checked={isVisible}
            disabled={!data}
            onCheckedChange={setVisible}
            aria-label="Toggle help center visibility"
          />
        </SettingRow>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Visibility"
      description="Show the help center on your public site and in your sidebar."
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm">Help center</div>
        </div>
        <Switch
          checked={isVisible}
          disabled={!data}
          onCheckedChange={setVisible}
          aria-label="Toggle help center visibility"
        />
      </div>
    </SectionCard>
  );
}

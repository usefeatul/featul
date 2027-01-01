"use client";

import AvatarUpload from "./AvatarUpload";
import AccountDetails from "./AccountDetails";
import SectionCard from "@/components/settings/global/SectionCard";
import { PropertyList } from "@/components/settings/global/properties";
import type { UserIdentity } from "./types";

/** Settings → Account → Profile: your name, photo and email, as properties. */
export default function Profile({ initialUser }: { initialUser?: UserIdentity | null }) {
  return (
    <SectionCard title="Profile">
      <PropertyList label="Profile">
        <AccountDetails initialUser={initialUser} photo={<AvatarUpload initialUser={initialUser} />} />
      </PropertyList>
    </SectionCard>
  );
}

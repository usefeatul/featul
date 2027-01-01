"use client";

import OAuthConnections from "./OAuthConnections";
import AvatarUpload from "./AvatarUpload";
import AccountDetails from "./AccountDetails";
import Passkeys, { type PasskeyItem } from "./Passkeys";
import TwoFactorAuth from "./TwoFactorAuth";
import { PasswordSetting } from "./Security";
import SectionCard from "@/components/settings/global/SectionCard";
import { useSettingsPlain } from "@/components/settings/global/plain";

type ProfileProps = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null;
  initialAccounts?: { id: string; accountId: string; providerId: string }[];
  initialPasskeys?: PasskeyItem[];
  /** Only the settings window uses it: two-factor sits with the sign-in methods there. */
  twoFactorEnabled?: boolean;
};

export default function Profile({
  initialUser,
  initialAccounts,
  initialPasskeys,
  twoFactorEnabled,
}: ProfileProps) {
  const plain = useSettingsPlain();
  if (plain) {
    const hasPassword = initialAccounts?.some((acc) => acc.providerId === "credential") ?? false;
    return (
      <>
        <SectionCard title="Profile">
          <AvatarUpload initialUser={initialUser} />
          <AccountDetails initialUser={initialUser} />
        </SectionCard>
        <SectionCard title="Sign-in methods">
          <Passkeys initialPasskeys={initialPasskeys} />
          <OAuthConnections initialAccounts={initialAccounts} />
          <PasswordSetting />
          <TwoFactorAuth twoFactorEnabled={twoFactorEnabled} hasPassword={hasPassword} />
        </SectionCard>
      </>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <SectionCard title="Personal details" contentClassName="py-0">
        <div className="-mx-5 [&>*]:px-5">
          <AvatarUpload initialUser={initialUser} />
          <AccountDetails initialUser={initialUser} />
        </div>
      </SectionCard>
      <SectionCard title="Sign-in methods" contentClassName="py-0">
        <div className="-mx-5 [&>*]:px-5">
          <Passkeys initialPasskeys={initialPasskeys} />
          <OAuthConnections initialAccounts={initialAccounts} />
        </div>
      </SectionCard>
    </div>
  );
}

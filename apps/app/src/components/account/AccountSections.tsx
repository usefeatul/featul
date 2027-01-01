"use client"

import React from "react"
import ProfileSection from "./Profile"
import SecuritySection from "./Security"
import DeleteAccount from "./DeleteAccount"
import type { PasskeyItem } from "./Passkeys"
import type { SessionItem } from "@/types/session"
import { plainGroupsClass, useSettingsPlain } from "@/components/settings/global/plain"

type Props = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null
  twoFactorEnabled?: boolean
  initialSessions?: SessionItem[]
  initialAccounts?: { id: string; accountId: string; providerId: string }[]
  initialPasskeys?: PasskeyItem[]
}

/**
 * The account page's groups. In the settings window (A · Rows) they are plain
 * groups: Profile, Sign-in methods (password and two-factor included), Sessions
 * and Danger. The full page keeps its cards.
 */
export default function AccountSections({ initialUser, twoFactorEnabled, initialSessions, initialAccounts, initialPasskeys }: Props) {
  const plain = useSettingsPlain()
  return (
    <section className={plain ? plainGroupsClass : "mx-auto flex w-full max-w-4xl flex-col gap-8"}>
      <ProfileSection
        initialUser={initialUser || undefined}
        initialAccounts={initialAccounts}
        initialPasskeys={initialPasskeys}
        twoFactorEnabled={twoFactorEnabled}
      />
      <SecuritySection initialSessions={initialSessions} initialAccounts={initialAccounts} twoFactorEnabled={twoFactorEnabled} />
      <DeleteAccount />
    </section>
  )
}

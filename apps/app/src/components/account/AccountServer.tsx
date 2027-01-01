import React from "react"
import AccountSections from "./AccountSections"
import type { PasskeyItem } from "./Passkeys"
import type { SessionItem } from "@/types/session"

type Props = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null
  twoFactorEnabled?: boolean
  initialSessions?: SessionItem[]
  initialAccounts?: { id: string; accountId: string; providerId: string }[]
  initialPasskeys?: PasskeyItem[]
}

/** Single-page account settings: profile, security, then the danger zone. Appearance has its own page. */
export default function AccountServer({ initialUser, twoFactorEnabled, initialSessions, initialAccounts, initialPasskeys }: Props) {
  return (
    <AccountSections
      initialUser={initialUser}
      twoFactorEnabled={twoFactorEnabled}
      initialSessions={initialSessions}
      initialAccounts={initialAccounts}
      initialPasskeys={initialPasskeys}
    />
  )
}

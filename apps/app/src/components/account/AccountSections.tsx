"use client"

import React from "react"
import Profile from "./Profile"
import SignInMethods from "./SignInMethods"
import ActiveSessions from "./ActiveSessions"
import DeleteAccount from "./DeleteAccount"
import type { PasskeyItem } from "./types"
import type { SessionItem } from "@/types/session"
import { SettingsPlainContext, plainGroupsClass } from "@/components/settings/global/plain"

type Props = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null
  twoFactorEnabled?: boolean
  initialSessions?: SessionItem[]
  initialAccounts?: { id: string; accountId: string; providerId: string }[]
  initialPasskeys?: PasskeyItem[]
}

/*
 * Settings → Account (Paper "Settings · Account options", 3 · Sign in with
 * logos): Profile, Sign in and Signed in on as properties, then Delete account.
 * The same design in the window and on the phone page.
 */
export default function AccountSections({ initialUser, twoFactorEnabled, initialSessions, initialAccounts, initialPasskeys }: Props) {
  return (
    <SettingsPlainContext.Provider value>
      <section className={plainGroupsClass}>
        <Profile initialUser={initialUser || undefined} />
        <SignInMethods initialAccounts={initialAccounts} initialPasskeys={initialPasskeys} twoFactorEnabled={twoFactorEnabled} />
        <ActiveSessions initialSessions={initialSessions} />
        <DeleteAccount />
      </section>
    </SettingsPlainContext.Provider>
  )
}

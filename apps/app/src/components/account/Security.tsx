"use client"

import React from "react"
import { useRouter, usePathname } from "next/navigation"
import SettingsCard from "@/components/global/SettingsCard"
import TwoFactorAuth from "@/components/account/TwoFactorAuth"
import ActiveSessions from "@/components/account/ActiveSessions"
import { useSettingsPlain } from "@/components/settings/global/plain"
import type { SessionItem } from "@/types/session"

/** Change password: a half-width card on the page, a row under Sign-in methods in the window. */
export function PasswordSetting() {
  const router = useRouter()
  const pathname = usePathname() || "/"
  const plain = useSettingsPlain()

  const onChangePassword = React.useCallback(() => {
    const redirect = encodeURIComponent(pathname)
    router.push(`/auth/forgot?redirect=${redirect}`)
  }, [router, pathname])

  return (
    <SettingsCard
      layout="stacked"
      title="Password"
      description={plain ? "Change the password you sign in with." : "Change your account password for security."}
      buttonLabel="Change password"
      onAction={onChangePassword}
    />
  )
}

export default function Security({ initialSessions, twoFactorEnabled, initialAccounts }: { initialSessions?: SessionItem[] | null; twoFactorEnabled?: boolean; initialAccounts?: { id: string; accountId: string; providerId: string }[] }) {
  const plain = useSettingsPlain()

  // Check if user has a password-based account (credential provider)
  const hasPassword = initialAccounts?.some(acc => acc.providerId === "credential") ?? false

  // In the window, password and two-factor sit under Sign-in methods (Profile); only sessions stay here.
  if (plain) return <ActiveSessions initialSessions={initialSessions} />

  return (
    <div className="space-y-8">
      <div className="grid gap-8 md:grid-cols-2 md:gap-x-4">
        <PasswordSetting />
        <TwoFactorAuth twoFactorEnabled={twoFactorEnabled} hasPassword={hasPassword} />
      </div>
      <ActiveSessions initialSessions={initialSessions} />
    </div>
  )
}

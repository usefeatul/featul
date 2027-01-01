"use client"

import React from "react"
import { usePathname, useRouter } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { authClient } from "@featul/auth/client"
import { cn } from "@featul/ui/lib/utils"
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover"
import { DeveloperIcon, GitHubIcon, GoogleIcon, PasskeyIcon } from "@/components/global/icons"
import { notion } from "@/components/requests/page/notion"
import SectionCard from "@/components/settings/global/SectionCard"
import { PropertyList, PropertyRow } from "@/components/settings/global/properties"
import { tileBg } from "@/components/settings/branding/pickers"
import TwoFactorAuth from "./TwoFactorAuth"
import type { PasskeyItem } from "./types"

/*
 * Settings → Account → Sign in (Paper "Settings · Account options", 3 · Sign in
 * with logos): every way to sign in is a picture tile. Ones you have are in
 * colour with a green tick and open a small menu; the rest are grey until you
 * hover, and a click sets them up.
 */

type LinkedAccount = { id: string; accountId: string; providerId: string }
type Provider = "google" | "github"
type MenuItem = { label: string; onSelect: () => void; danger?: boolean }

const PROVIDERS: { id: Provider; name: string }[] = [
  { id: "google", name: "Google" },
  { id: "github", name: "GitHub" },
]

/** The label sits level with the pictures, not their names. */
const tileRowClass = "[&>dt]:h-[62px]"

const dangerItemClass = "text-[#C4554D] dark:text-[#E16F64]"

function TickBadge() {
  return (
    <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-[#4DAB9A] ring-2 ring-white dark:ring-[#191919]">
      <svg viewBox="0 0 16 16" aria-hidden className="size-2.5">
        <path d="M6.2 12.5 2 8.3l1.6-1.6 2.6 2.6 6.2-6.2L14 4.7z" fill="#FFFFFF" />
      </svg>
    </span>
  )
}

/** One way to sign in: a picture with its name under it. */
function MethodTile({
  name,
  on,
  busy,
  picture,
  addLabel,
  onAdd,
  menu,
}: {
  name: string
  on: boolean
  busy?: boolean
  picture: React.ReactNode
  /** What a click does while it isn't set up, for screen readers. */
  addLabel: string
  onAdd: () => void
  /** What a set-up tile offers. */
  menu: MenuItem[]
}) {
  const [open, setOpen] = React.useState(false)
  const tileClass =
    "group flex cursor-pointer flex-col items-center gap-1.5 outline-none disabled:cursor-default disabled:opacity-60"
  const face = (
    <>
      <span
        className={cn(
          "relative flex h-[46px] w-[72px] items-center justify-center rounded-[7px] transition-shadow",
          tileBg,
          "ring-1 ring-[#37352F]/[0.09] group-hover:ring-[#37352F]/[0.2] group-focus-visible:ring-2 group-focus-visible:ring-[#2383E2] dark:ring-white/[0.09] dark:group-hover:ring-white/[0.2]",
        )}
      >
        <span className={cn("flex transition", !on && "opacity-45 grayscale group-hover:opacity-100 group-hover:grayscale-0")}>
          {picture}
        </span>
        {on ? <TickBadge /> : null}
      </span>
      <span className={cn("text-xs leading-4", on ? cn("font-medium", notion.text) : notion.label)}>{name}</span>
    </>
  )

  if (!on) {
    return (
      <button type="button" aria-label={addLabel} disabled={busy} onClick={onAdd} className={tileClass}>
        {face}
      </button>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`${name}, set up`} disabled={busy} className={tileClass}>
          {face}
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <PopoverList>
          {menu.map((item) => (
            <PopoverListItem
              key={item.label}
              role="menuitem"
              className={item.danger ? dangerItemClass : undefined}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
            >
              {item.label}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  )
}

function PasswordPicture() {
  return (
    <span className="flex gap-[3px]" aria-hidden>
      {[0, 1, 2, 3].map((dot) => (
        <span key={dot} className="size-1.5 rounded-full bg-[#37352F] dark:bg-[#D4D4D4]" />
      ))}
    </span>
  )
}

export default function SignInMethods({
  initialAccounts,
  initialPasskeys,
  twoFactorEnabled,
}: {
  initialAccounts?: LinkedAccount[]
  initialPasskeys?: PasskeyItem[]
  twoFactorEnabled?: boolean
}) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname() || "/"
  const [busy, setBusy] = React.useState<string | null>(null)

  // Every linked account, the password ("credential") included.
  const { data: accounts = [] } = useQuery<LinkedAccount[]>({
    queryKey: ["linked-accounts"],
    queryFn: async () => {
      const result = await authClient.listAccounts()
      if (result && typeof result === "object" && "data" in result && Array.isArray(result.data)) {
        return result.data as LinkedAccount[]
      }
      return Array.isArray(result) ? (result as LinkedAccount[]) : []
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    initialData: initialAccounts,
    placeholderData: (prev) => prev,
  })

  const { data: passkeys } = useQuery<PasskeyItem[] | null>({
    queryKey: ["passkeys"],
    queryFn: async () => {
      const result = await authClient.passkey.listUserPasskeys()
      if (result && typeof result === "object" && "data" in result) {
        return (result as { data: PasskeyItem[] }).data
      }
      return Array.isArray(result) ? result : []
    },
    initialData: initialPasskeys,
    placeholderData: (prev) => prev,
    staleTime: 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })

  const linked = (provider: string) => accounts.find((account) => account.providerId === provider)
  const hasPassword = Boolean(linked("credential"))
  const passkeyCount = Array.isArray(passkeys) ? passkeys.length : 0

  const connect = React.useCallback(
    async (provider: Provider, name: string) => {
      if (busy) return
      setBusy(provider)
      try {
        const result = await authClient.linkSocial({ provider, callbackURL: window.location.href })
        const error = result && typeof result === "object" && "error" in result ? (result.error as { message?: string } | null) : null
        if (error) throw new Error(error.message || `Couldn't connect ${name}`)
        const data = result && typeof result === "object" && "data" in result ? (result.data as { url?: string } | null) : null
        const url = data?.url ?? (result && typeof result === "object" && "url" in result ? (result as { url?: string }).url : undefined)
        if (!url) throw new Error(`Couldn't connect ${name}`)
        // Off to the provider; it sends you back here.
        window.location.href = url
      } catch (e: unknown) {
        toast.error(e instanceof Error ? e.message : `Couldn't connect ${name}`)
        setBusy(null)
      }
    },
    [busy],
  )

  const disconnect = React.useCallback(
    async (provider: Provider, name: string) => {
      const account = accounts.find((a) => a.providerId === provider)
      if (busy || !account) return
      if (accounts.length <= 1) {
        toast.error(`${name} is your only way to sign in. Add another first.`)
        return
      }
      setBusy(provider)
      try {
        const { error } = await authClient.unlinkAccount({ accountId: account.id })
        if (error) throw new Error(error.message || `Couldn't disconnect ${name}`)
        toast.success(`${name} disconnected`)
        await queryClient.invalidateQueries({ queryKey: ["linked-accounts"] })
      } catch (e: unknown) {
        toast.error(e instanceof Error ? e.message : `Couldn't disconnect ${name}`)
      } finally {
        setBusy(null)
      }
    },
    [accounts, busy, queryClient],
  )

  const addPasskey = React.useCallback(async () => {
    if (busy) return
    setBusy("passkey")
    const toastId = toast.loading("Setting up a passkey…")
    try {
      const result = await authClient.passkey.addPasskey({ authenticatorAttachment: "platform" })
      if (result?.error) throw new Error(result.error.message || "Couldn't add the passkey")
      toast.success("Passkey added", { id: toastId })
      await queryClient.invalidateQueries({ queryKey: ["passkeys"] })
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Couldn't add the passkey", { id: toastId })
    } finally {
      setBusy(null)
    }
  }, [busy, queryClient])

  const removePasskeys = React.useCallback(async () => {
    if (busy || !passkeys?.length) return
    setBusy("passkey")
    const toastId = toast.loading(passkeys.length > 1 ? "Removing passkeys…" : "Removing the passkey…")
    try {
      await Promise.all(passkeys.map((passkey) => authClient.passkey.deletePasskey({ id: passkey.id })))
      toast.success(passkeys.length > 1 ? "Passkeys removed" : "Passkey removed", { id: toastId })
      await queryClient.invalidateQueries({ queryKey: ["passkeys"] })
    } catch {
      toast.error("Couldn't remove the passkeys", { id: toastId })
    } finally {
      setBusy(null)
    }
  }, [busy, passkeys, queryClient])

  const redirect = encodeURIComponent(pathname)

  return (
    <SectionCard title="Sign in">
      <PropertyList label="Sign in">
        <PropertyRow icon={DeveloperIcon} label="Methods" className={tileRowClass}>
          <div className="flex flex-wrap gap-3 py-2">
            {PROVIDERS.map((provider) => (
              <MethodTile
                key={provider.id}
                name={provider.name}
                on={Boolean(linked(provider.id))}
                busy={busy === provider.id}
                picture={
                  provider.id === "google" ? (
                    <GoogleIcon className="size-5" />
                  ) : (
                    <GitHubIcon className="size-5 text-[#37352F] dark:text-[#D4D4D4]" />
                  )
                }
                addLabel={`Connect ${provider.name}`}
                onAdd={() => void connect(provider.id, provider.name)}
                menu={[{ label: `Disconnect ${provider.name}`, danger: true, onSelect: () => void disconnect(provider.id, provider.name) }]}
              />
            ))}
            <MethodTile
              name={passkeyCount > 1 ? `${passkeyCount} passkeys` : "Passkey"}
              on={passkeyCount > 0}
              busy={busy === "passkey"}
              picture={<PasskeyIcon className="size-5 text-[#37352F] dark:text-[#D4D4D4]" />}
              addLabel="Add a passkey"
              onAdd={() => void addPasskey()}
              menu={[
                { label: "Add another passkey", onSelect: () => void addPasskey() },
                { label: passkeyCount > 1 ? "Remove passkeys" : "Remove passkey", danger: true, onSelect: () => void removePasskeys() },
              ]}
            />
            <MethodTile
              name="Password"
              on={hasPassword}
              picture={<PasswordPicture />}
              addLabel="Set a password"
              onAdd={() => {
                window.location.href = `/auth/setpassword?redirect=${redirect}`
              }}
              menu={[{ label: "Change password", onSelect: () => router.push(`/auth/forgot?redirect=${redirect}`) }]}
            />
          </div>
        </PropertyRow>
        <TwoFactorAuth twoFactorEnabled={twoFactorEnabled} hasPassword={hasPassword} />
      </PropertyList>
    </SectionCard>
  )
}

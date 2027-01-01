"use client"

import * as React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { client } from "@featul/api/client"
import { useSession } from "@featul/auth/client"
import { cn } from "@featul/ui/lib/utils"
import { notion } from "@/components/requests/page/notion"
import { Bell, CheckIcon, RssIcon } from "@/components/global/icons"
import { useSubdomainAuthModal } from "@/hooks/useSubdomainAuthModal"
import SubdomainAuthModal from "../SubdomainAuthModal"

const actionClass = cn(
  "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60 [&_svg]:size-3.5",
  notion.font,
)

/** Whether the visitor gets changelog emails, a toggle that asks them to sign in first, and the sign-in modal to render. */
export function useChangelogSubscription(slug: string) {
  const { data: session } = useSession()
  const signedIn = Boolean(session?.user)
  const queryClient = useQueryClient()
  const queryKey = ["changelog-subscription", slug, session?.user?.id]
  const [pending, setPending] = React.useState(false)
  const {
    isOpen: isAuthOpen,
    setOpen: setAuthOpen,
    mode: authMode,
    setMode: setAuthMode,
    redirectTo: authRedirect,
    openAuth,
  } = useSubdomainAuthModal()

  const { data } = useQuery({
    queryKey,
    enabled: signedIn,
    queryFn: async () => {
      const res = await client.changelog.subscriptionStatus.$get({ slug })
      if (!res.ok) return { subscribed: false }
      return (await res.json()) as { subscribed: boolean }
    },
    staleTime: 30_000,
  })
  const subscribed = signedIn && Boolean(data?.subscribed)

  const toggle = async () => {
    if (!signedIn) {
      toast.info("Sign in to subscribe to changelog updates")
      openAuth("sign-in")
      return
    }
    setPending(true)
    try {
      const res = subscribed
        ? await client.changelog.unsubscribe.$post({ slug })
        : await client.changelog.subscribe.$post({ slug })
      if (!res.ok) throw new Error("Request failed")
      const next = (await res.json()) as { subscribed: boolean }
      queryClient.setQueryData(queryKey, next)
      toast.success(
        next.subscribed ? "Subscribed. We'll email you when there's a new update." : "Unsubscribed from changelog emails",
      )
    } catch {
      toast.error("Couldn't update your subscription. Please try again.")
    } finally {
      setPending(false)
    }
  }

  const authModal = (
    <SubdomainAuthModal
      open={isAuthOpen}
      onOpenChange={setAuthOpen}
      mode={authMode}
      onModeChange={setAuthMode}
      redirectTo={authRedirect}
    />
  )

  return { subscribed, pending, toggle, authModal }
}

/** RSS link and a sign-in-gated "Subscribe" toggle for changelog emails, beside the page title. */
export function ChangelogSubscribeBar({ slug }: { slug: string }) {
  const { subscribed, pending, toggle, authModal } = useChangelogSubscription(slug)
  return (
    <>
      <a
        href="/changelog/feed.xml"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(actionClass, "text-[#5F5E5B] dark:text-[#9B9B9B]", notion.hover, "[&_svg]:text-[#91918E]")}
      >
        <RssIcon />
        RSS
      </a>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={subscribed}
        className={cn(
          actionClass,
          "px-2.5 font-medium",
          subscribed
            ? cn(notion.label, notion.hover)
            : cn("bg-[#F1F1EF] hover:bg-[#E9E9E7] dark:bg-white/[0.06] dark:hover:bg-white/[0.09]", notion.text),
        )}
      >
        {subscribed ? <CheckIcon /> : <Bell />}
        {subscribed ? "Subscribed" : "Subscribe"}
      </button>
      {authModal}
    </>
  )
}

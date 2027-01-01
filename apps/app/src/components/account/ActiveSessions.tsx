"use client"

import React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { authClient } from "@featul/auth/client"
import { client } from "@featul/api/client"
import { DesktopIcon, PhoneIcon, TabletIcon } from "@/components/global/icons"

import type { SessionItem } from "@/types/session"
import { parseUserAgent } from "@/utils/agent"
import SectionCard from "@/components/settings/global/SectionCard"
import { cn } from "@featul/ui/lib/utils"
import { notion } from "@/components/requests/page/notion"
import { PlainEmpty, PlainMore } from "@/components/settings/global/plain"
import { PropertyList, PropertyRow, propertyDangerActionClass, propertyTextClass } from "@/components/settings/global/properties"
import { useTimeLabel } from "@/components/providers/PrefsProvider"

/** How many devices show before "N more". */
const VISIBLE = 6

/** A phone, a tablet or a computer, from the browser's user agent. */
function deviceIcon(userAgent: string | null | undefined) {
    const ua = String(userAgent || "")
    if (/iPad|Tablet/i.test(ua)) return TabletIcon
    if (/iPhone|Android.*Mobile|Mobile/i.test(ua)) return PhoneIcon
    return DesktopIcon
}

/*
 * Settings → Account → Signed in on (Paper "Settings · Account options", 3): one
 * property per device, named by browser and system, this device first.
 */


export default function ActiveSessions({ initialSessions }: { initialSessions?: SessionItem[] | null }) {
    const queryClient = useQueryClient()
    const timeLabel = useTimeLabel()
    const [revoking, setRevoking] = React.useState<string | null>(null)
    const [expanded, setExpanded] = React.useState(false)

    const { data: sessions } = useQuery<SessionItem[] | null>({
        queryKey: ["sessions"],
        queryFn: async () => {
            const res = await client.account.listSessions.$get()
            const data = (await res.json().catch(() => null)) as { sessions?: SessionItem[] } | null
            return Array.isArray(data?.sessions) ? data.sessions : []
        },
        staleTime: 60_000,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        initialData: () => (initialSessions || null),
        placeholderData: (prev) => prev,
    })

    const onSignOutAll = React.useCallback(async () => {
        const toastId = toast.loading("Signing out the other devices…")
        try {
            await authClient.revokeOtherSessions()
            toast.success("Signed out everywhere else", { id: toastId })
            queryClient.invalidateQueries({ queryKey: ["sessions"] })
        } catch {
            toast.error("Couldn't sign out the other devices", { id: toastId })
        }
    }, [queryClient])

    const revokeOne = React.useCallback(async (sessionId: string, isCurrent: boolean) => {
        if (revoking) return
        setRevoking(sessionId)
        const toastId = toast.loading("Signing out…")
        try {
            const res = await client.account.revokeSession.$post({ sessionId })
            const data = (await res.json().catch(() => null)) as { revokedCurrentSession?: boolean } | null

            if (data?.revokedCurrentSession || isCurrent) {
                await authClient.signOut()
                toast.success("Signed out", { id: toastId })
                window.location.reload()
            } else {
                toast.success("Signed out that device", { id: toastId })
                queryClient.invalidateQueries({ queryKey: ["sessions"] })
            }
        } catch {
            toast.error("Couldn't sign that device out", { id: toastId })
        } finally {
            setRevoking(null)
        }
    }, [revoking, queryClient])

    // This device first, then the rest; a long list folds after a few.
    const all = [...(sessions || [])].sort((a, b) => Number(Boolean(b.isCurrent)) - Number(Boolean(a.isCurrent)))
    const visible = expanded ? all : all.slice(0, VISIBLE)
    const hidden = all.length - visible.length
    const others = all.some((s) => !s.isCurrent)

    return (
        <SectionCard
            title="Signed in on"
            action={
                others ? (
                    <button type="button" onClick={onSignOutAll} className={propertyDangerActionClass}>
                        Sign out the others
                    </button>
                ) : undefined
            }
        >
            {all.length === 0 ? (
                <PlainEmpty>No devices are signed in.</PlainEmpty>
            ) : (
                <PropertyList label="Signed in on">
                    {visible.map((s) => {
                        const isCurrent = Boolean(s.isCurrent)
                        const since = s.createdAt ? timeLabel(String(s.createdAt)) : ""
                        return (
                            <PropertyRow
                                key={s.id}
                                icon={deviceIcon(s.userAgent)}
                                label={parseUserAgent(s.userAgent)}
                                action={
                                    isCurrent ? (
                                        <span className="px-1.5 text-[13px] leading-4 font-medium text-[#448361] dark:text-[#6FB38A]">This device</span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => revokeOne(s.id, isCurrent)}
                                            disabled={!!revoking}
                                            className={propertyDangerActionClass}
                                        >
                                            {revoking === s.id ? "Signing out…" : "Sign out"}
                                        </button>
                                    )
                                }
                            >
                                {/* Sized by the row, not its text, so a long address truncates instead of pushing the row onto two lines on phones. */}
                                <span className={cn("min-w-0 flex-1 truncate [contain:inline-size]", propertyTextClass)}>
                                    {isCurrent ? "Active now" : since ? `Signed in ${since}` : "Signed in"}
                                    {s.ipAddress ? <span className={cn("tabular-nums", notion.label)}>{` · ${s.ipAddress}`}</span> : null}
                                </span>
                            </PropertyRow>
                        )
                    })}
                    {hidden > 0 || expanded ? (
                        <div className="pt-1">
                            <PlainMore hidden={hidden} open={expanded} onToggle={() => setExpanded((v) => !v)} />
                        </div>
                    ) : null}
                </PropertyList>
            )}
        </SectionCard>
    )
}

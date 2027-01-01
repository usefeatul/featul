"use client"

import React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { authClient } from "@featul/auth/client"
import { client } from "@featul/api/client"
import SettingsCard from "@/components/global/SettingsCard"
import { LoaderIcon } from "@/components/global/icons";
import { Button } from "@featul/ui/components/button"

import type { SessionItem } from "@/types/session"
import { parseUserAgent } from "@/utils/agent"
import SectionCard from "@/components/settings/global/SectionCard"
import { ActionTooltip } from "@/components/global/ActionTooltip"
import { cn } from "@featul/ui/lib/utils"
import { notion } from "@/components/requests/page/notion"
import { PlainEmpty, PlainMore, PlainTable, plainRowActionsClass, plainTableRowClass, useSettingsPlain } from "@/components/settings/global/plain"

/** How many sessions the window lists before "N more". */
const PLAIN_VISIBLE = 6



export default function ActiveSessions({ initialSessions }: { initialSessions?: SessionItem[] | null }) {
    const queryClient = useQueryClient()
    const plain = useSettingsPlain()
    const [revoking, setRevoking] = React.useState<string | null>(null)
    const [expanded, setExpanded] = React.useState(false)

    const { data: sessions, isFetching } = useQuery<SessionItem[] | null>({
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
        const toastId = toast.loading("Signing out...")
        try {
            await authClient.revokeOtherSessions()
            toast.success("Signed out of other devices", { id: toastId })
            queryClient.invalidateQueries({ queryKey: ["sessions"] })
        } catch {
            toast.error("Failed to sign out other devices", { id: toastId })
        }
    }, [queryClient])

    const revokeOne = React.useCallback(async (sessionId: string, isCurrent: boolean) => {
        if (revoking) return
        setRevoking(sessionId)
        const toastId = toast.loading("Removing session...")
        try {
            const res = await client.account.revokeSession.$post({ sessionId })
            const data = (await res.json().catch(() => null)) as { revokedCurrentSession?: boolean } | null

            if (data?.revokedCurrentSession || isCurrent) {
                await authClient.signOut()
                toast.success("Signed out", { id: toastId })
                window.location.reload()
            } else {
                toast.success("Session removed", { id: toastId })
                queryClient.invalidateQueries({ queryKey: ["sessions"] })
            }
        } catch {
            toast.error("Failed to remove session", { id: toastId })
        } finally {
            setRevoking(null)
        }
    }, [revoking, queryClient])

    if (plain) {
        // Window (A · Rows): one quiet row per device, this device first and marked in
        // faint text, Remove only on hover.
        const all = [...(sessions || [])].sort((a, b) => Number(Boolean(b.isCurrent)) - Number(Boolean(a.isCurrent)))
        const visible = expanded ? all : all.slice(0, PLAIN_VISIBLE)
        const hidden = all.length - visible.length
        const others = all.some((s) => !s.isCurrent)
        return (
            <SectionCard
                title="Sessions"
                meta={all.length > 0 ? String(all.length) : undefined}
                description="Browsers and devices signed in to your account."
                action={
                    others ? (
                        <Button type="button" variant="card" onClick={onSignOutAll}>
                            Sign out other devices
                        </Button>
                    ) : undefined
                }
            >
                {all.length === 0 ? <PlainEmpty>No active sessions.</PlainEmpty> : (
                <PlainTable
                    label="Sessions"
                    head={
                        <>
                            <span className="flex-[1.2]">Device</span>
                            <span className="flex-1">IP address</span>
                            <span className="w-24 shrink-0">Expires</span>
                            <span aria-hidden className="w-[76px] shrink-0" />
                        </>
                    }
                    footer={hidden > 0 || expanded ? <PlainMore hidden={hidden} open={expanded} onToggle={() => setExpanded((v) => !v)} /> : null}
                >
                    {visible.map((s) => {
                        const isCurrent = Boolean(s.isCurrent)
                        const deviceName = parseUserAgent(s.userAgent)
                        const exp = s.expiresAt
                            ? new Date(s.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                            : null
                        return (
                            <div key={s.id} role="row" className={plainTableRowClass}>
                                <span role="cell" className="flex min-w-0 flex-[1.2] items-center gap-2">
                                    <span className="truncate font-medium">{deviceName}</span>
                                    {isCurrent ? <span className="shrink-0 text-xs text-[#448361] dark:text-[#6FB38A]">This device</span> : null}
                                </span>
                                <span role="cell" className={cn("min-w-0 flex-1 truncate tabular-nums", notion.label)}>{s.ipAddress || "Unknown"}</span>
                                <span role="cell" className={cn("w-24 shrink-0 text-xs tabular-nums", notion.label)}>{exp ?? "Never"}</span>
                                <div role="cell" className={cn("w-[76px] justify-end", plainRowActionsClass)}>
                                    <ActionTooltip label={isCurrent ? "Sign out of this device" : "Sign this device out"}>
                                        <Button
                                            type="button"
                                            variant="card"
                                            onClick={() => revokeOne(s.id, isCurrent)}
                                            disabled={!!revoking}
                                        >
                                            {revoking === s.id ? "Removing…" : isCurrent ? "Sign out" : "Remove"}
                                        </Button>
                                    </ActionTooltip>
                                </div>
                            </div>
                        )
                    })}
                </PlainTable>
                )}
            </SectionCard>
        )
    }

    return (
        <SettingsCard
            title="Active Sessions"
            description={
                <div className="space-y-3">
                    <div className="text-sm text-accent mb-2">
                        Manage your active sessions on other devices and browsers.
                    </div>
                    {isFetching ? (
                        <div className="flex items-center gap-2 text-sm text-accent py-4">
                            <LoaderIcon className="size-4" />
                            Loading sessions...
                        </div>
                    ) : (
                        <div className="-mx-5 flex flex-col [&>div]:px-5">
                            {(sessions || []).slice(0, expanded ? undefined : 8).map((s) => {
                                const isCurrent = Boolean(s.isCurrent)
                                const deviceName = parseUserAgent(s.userAgent)

                                const ip = String(s.ipAddress || "-")
                                const exp = s.expiresAt
                                    ? new Date(s.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                                    : "-"

                                return (
                                    <div
                                        key={s.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between py-4 gap-3"
                                    >
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-medium truncate">{deviceName}</span>
                                                    {isCurrent && (
                                                        <span className="text-xs px-1.5 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium shrink-0">
                                                            Current
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-3 text-xs text-accent">
                                                    <span className="hidden sm:inline text-border">•</span>
                                                    <span>{ip}</span>
                                                    <span className="text-border">•</span>
                                                    <span>Exp: {exp}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex justify-end sm:ml-auto shrink-0">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 text-xs"
                                                onClick={() => revokeOne(s.id, isCurrent)}
                                                disabled={!!revoking}
                                            >
                                                {revoking === s.id ? "Removing..." : "Remove"}
                                            </Button>
                                        </div>
                                    </div>
                                )
                            })}

                            {sessions && sessions.length > 8 && !expanded && (
                                <Button
                                    variant="card"
                                    className="w-full text-accent mt-2 gap-2"
                                    onClick={() => setExpanded(true)}
                                >
                                    <LoaderIcon className="size-4" />
                                    Load more sessions
                                </Button>
                            )}

                            {(!sessions || sessions.length === 0) && (
                                <div className="text-sm text-accent py-2">No active sessions found.</div>
                            )}
                        </div>
                    )}
                </div>
            }
            buttonLabel="Sign out all other devices"
            buttonVariant="destructive"
            onAction={onSignOutAll}
        />
    )
}

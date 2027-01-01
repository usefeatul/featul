"use client"

import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { HTTPException } from "hono/http-exception"
import { type PropsWithChildren, useState } from "react"
import { usePathname } from "next/navigation"
import { Toaster } from "@featul/ui/components/sonner"
import { TooltipProvider } from "@featul/ui/components/tooltip"
import { LoaderIcon, TickIcon } from "@/components/global/icons"
import { PostHogIdentifier } from "./PostHogIdentifier"
import { PrefsProvider, type PrefsAccount } from "./PrefsProvider"
import type { Prefs } from "@/lib/prefs"

function WidgetAwareChrome({ children }: PropsWithChildren) {
  const pathname = usePathname()
  const isWidget = pathname?.startsWith("/widget")
  return (
    <>
      {isWidget ? null : <PostHogIdentifier />}
      {children}
      {isWidget ? null : (
        <Toaster
          position="bottom-right"
          icons={{
            success: <TickIcon className="size-4 text-green-600 dark:text-green-400" />,
            loading: <LoaderIcon className="size-4" />,
          }}
        />
      )}
    </>
  )
}

export const Providers = ({
  children,
  initialPrefs,
  prefsAccount,
}: PropsWithChildren<{ initialPrefs?: Prefs; prefsAccount?: PrefsAccount }>) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (err) => {
            if (err instanceof HTTPException) {
              // global error handling, e.g. toast notification ...
            }
          },
        }),
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <PrefsProvider initialPrefs={initialPrefs} account={prefsAccount}>
        {/* One provider for every tooltip: after one opens, the next opens at once and slides over. */}
        <TooltipProvider>
          <WidgetAwareChrome>{children}</WidgetAwareChrome>
        </TooltipProvider>
      </PrefsProvider>
    </QueryClientProvider>
  )
}

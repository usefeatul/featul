"use client"

import React from "react"
import { cn } from "@featul/ui/lib/utils"
import { TrashIcon } from "@/components/global/icons"
import { notion } from "@/components/requests/page/notion"
import { DeleteAccountDialog } from "@/components/account/DeleteAccountDialog"

/** The last line of Account: one red row that opens the delete dialog. */
export default function DeleteAccount() {
    const [open, setOpen] = React.useState(false)

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className={cn(
                    "group -mx-1.5 flex min-h-9 cursor-pointer items-center gap-3 rounded-[4px] px-1.5 text-left text-sm leading-[18px] transition-colors",
                    "hover:bg-[#FDEBEC] focus-visible:bg-[#FDEBEC] focus-visible:outline-none dark:hover:bg-[#332523] dark:focus-visible:bg-[#332523]",
                )}
            >
                <span className="flex w-32 shrink-0 items-center gap-2 text-[#C4554D] sm:w-40 dark:text-[#E16F64]">
                    <TrashIcon className="size-4 shrink-0" />
                    Delete account
                </span>
                <span className={cn("min-w-0 truncate max-sm:hidden", notion.label)}>Deletes your account and the workspaces you own</span>
            </button>
            <DeleteAccountDialog open={open} onOpenChange={setOpen} redirectTo="/" />
        </>
    )
}

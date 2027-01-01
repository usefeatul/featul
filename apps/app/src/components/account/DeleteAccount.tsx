"use client"

import React from "react"
import SettingsCard from "@/components/global/SettingsCard"
import { DeleteAccountDialog } from "@/components/account/DeleteAccountDialog"
import SectionCard from "@/components/settings/global/SectionCard"
import { useSettingsPlain } from "@/components/settings/global/plain"

export default function DeleteAccount() {
    const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
    const plain = useSettingsPlain()

    if (plain) {
        return (
            <SectionCard title="Danger">
                <SettingsCard
                    title="Delete account"
                    description="Permanently deletes your account and its data."
                    buttonLabel="Delete account"
                    buttonVariant="destructive"
                    onAction={() => setDeleteDialogOpen(true)}
                />
                <DeleteAccountDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} redirectTo="/" />
            </SectionCard>
        )
    }

    return (
        <>
            <SettingsCard
                title="Delete Account"
                description="Permanently delete your account and all data."
                buttonLabel="Delete Account"
                buttonVariant="destructive"
                onAction={() => setDeleteDialogOpen(true)}
            />
            <DeleteAccountDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                redirectTo="/"
            />
        </>
    )
}

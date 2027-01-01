"use server";

import { z } from "zod";
import {
  getServerSession,
  listServerAccounts,
  listServerPasskeys,
  listServerSessions,
} from "@featul/auth/session";
import { getSettingsInitialData, listUserWorkspaces } from "@/lib/workspace";

/**
 * Everything the settings window shows, in one go: every workspace section and
 * the person's account. The window loads it in the background before it is
 * opened, so a section paints straight away instead of behind a spinner. The
 * full settings page loads the same data on the server, one section at a time.
 */
export async function loadSettingsWindow(slugInput: string) {
  const slug = z.string().min(1).max(64).parse(slugInput);
  const session = await getServerSession();
  if (!session?.user?.id) throw new Error("Sign in to open settings");
  const workspaces = await listUserWorkspaces(session.user.id);
  if (!workspaces.some((workspace) => workspace.slug === slug)) {
    throw new Error("Workspace access denied");
  }

  const [workspace, sessions, accounts, passkeys] = await Promise.all([
    getSettingsInitialData(slug, session.user.id),
    listServerSessions(),
    listServerAccounts(),
    listServerPasskeys(),
  ]);
  const { name, email, image, twoFactorEnabled } = session.user;
  return {
    workspace,
    account: {
      user: { name, email, image },
      twoFactorEnabled: Boolean(twoFactorEnabled),
      sessions,
      accounts,
      passkeys,
    },
  };
}

export type SettingsWindowData = Awaited<ReturnType<typeof loadSettingsWindow>>;

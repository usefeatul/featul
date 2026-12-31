"use server";

import { z } from "zod";
import {
  getServerSession,
  listServerAccounts,
  listServerPasskeys,
  listServerSessions,
} from "@featul/auth/session";
import { getSettingsInitialData, listUserWorkspaces } from "@/lib/workspace";
import { SECTIONS } from "@/config/sections";

const sectionSchema = z.enum(SECTIONS.map((s) => s.value) as [string, ...string[]]);

/**
 * What one settings section needs to paint, for the settings window. The full
 * settings page loads the same data on the server.
 */
export async function loadSettingsSection(slugInput: string, sectionInput: string) {
  const slug = z.string().min(1).max(64).parse(slugInput);
  const section = sectionSchema.parse(sectionInput);
  const session = await getServerSession();
  if (!session?.user?.id) throw new Error("Sign in to open settings");
  const workspaces = await listUserWorkspaces(session.user.id);
  if (!workspaces.some((workspace) => workspace.slug === slug)) {
    throw new Error("Workspace access denied");
  }

  if (section === "appearance") return { kind: "appearance" as const };

  if (section === "account") {
    const [sessions, accounts, passkeys] = await Promise.all([
      listServerSessions(),
      listServerAccounts(),
      listServerPasskeys(),
    ]);
    const { name, email, image, twoFactorEnabled } = session.user;
    return {
      kind: "account" as const,
      user: { name, email, image },
      twoFactorEnabled: Boolean(twoFactorEnabled),
      sessions,
      accounts,
      passkeys,
    };
  }

  const data = await getSettingsInitialData(slug, session.user.id, section);
  return { kind: "workspace" as const, data };
}

export type SettingsSectionData = Awaited<ReturnType<typeof loadSettingsSection>>;

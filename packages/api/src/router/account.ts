import { j, privateProcedure } from "../jstack";
import { and, desc, eq } from "drizzle-orm";
import { session, userPreference } from "@featul/db";
import { deleteAccountAfterBillingCheck } from "@featul/auth/billing/deletion";
import { BillingConflictError } from "@featul/auth/billing/mutations";
import { BillingBusyError } from "@featul/auth/billing/lock";
import {
  deleteAccountInputSchema,
  removeDeviceAccountInputSchema,
  revokeSessionInputSchema,
  savePreferencesInputSchema,
  switchDeviceAccountInputSchema,
} from "../validators/account";
import { HTTPException } from "hono/http-exception";
import { auth } from "@featul/auth/auth";
import { splitSetCookieHeader } from "better-auth/cookies";
import type {
  DeviceSessionAuthApi,
  DeviceSessionEntry,
  HeaderAppender,
  HeadersWithGetSetCookie,
  RequestCarrier,
  SessionCarrier,
} from "../types/account";

const MAX_DEVICE_ACCOUNTS = 3;

const deviceSessionAuthApi = auth.api as DeviceSessionAuthApi;

function getRawHeaders(c: unknown): Headers {
  const carrier = c as RequestCarrier;
  const raw = carrier.req?.raw?.headers || carrier.request?.headers;
  if (raw instanceof Headers) return raw;
  return new Headers(raw || {});
}

function getSessionToken(value: SessionCarrier | null | undefined): string {
  return typeof value?.session?.token === "string" ? value.session.token : "";
}

function parseDeviceSessions(value: unknown): DeviceSessionEntry[] {
  if (!Array.isArray(value)) return [];
  return value as DeviceSessionEntry[];
}

function appendSetCookieHeaders(c: HeaderAppender, headers: Headers): void {
  const headersWithGetSetCookie = headers as HeadersWithGetSetCookie;
  const cookies =
    typeof headersWithGetSetCookie.getSetCookie === "function"
      ? headersWithGetSetCookie.getSetCookie()
      : splitSetCookieHeader(headers.get("set-cookie") || "");

  for (const cookie of cookies) {
    if (!cookie) continue;
    c.header("set-cookie", cookie, { append: true });
  }
}

function buildDeviceAccounts({
  deviceSessions,
  currentUserId,
  currentToken,
  currentName,
  currentImage,
}: {
  deviceSessions: DeviceSessionEntry[];
  currentUserId: string;
  currentToken: string;
  currentName: string;
  currentImage: string;
}): { userId: string; name: string; image: string; isCurrent: boolean }[] {
  const seenUserIds = new Set<string>();
  const accounts = deviceSessions
    .map((entry) => {
      const userId = String(entry?.user?.id || "").trim();
      const sessionToken = String(entry?.session?.token || "").trim();
      if (!userId || !sessionToken || seenUserIds.has(userId)) return null;
      seenUserIds.add(userId);

      const email = String(entry?.user?.email || "").trim();
      const fallbackName = email ? email.split("@")[0] : "Account";
      const name =
        String(entry?.user?.name || fallbackName || "Account").trim() ||
        "Account";
      const image =
        typeof entry?.user?.image === "string" ? entry.user.image : "";

      return {
        userId,
        name,
        image,
        isCurrent:
          userId === currentUserId ||
          (Boolean(currentToken) && sessionToken === currentToken),
      };
    })
    .filter(
      (
        entry,
      ): entry is {
        userId: string;
        name: string;
        image: string;
        isCurrent: boolean;
      } => Boolean(entry),
    );

  if (!accounts.some((account) => account.isCurrent)) {
    accounts.unshift({
      userId: currentUserId || "__current__",
      name: currentName,
      image: currentImage,
      isCurrent: true,
    });
  }

  return accounts;
}

export function createAccountRouter() {
  return j.router({
    listSessions: privateProcedure.get(async ({ ctx, c }) => {
      const userId = ctx.session.user.id;
      const currentToken = getSessionToken(ctx.session);

      const rows = await ctx.db
        .select({
          id: session.id,
          token: session.token,
          userAgent: session.userAgent,
          ipAddress: session.ipAddress,
          createdAt: session.createdAt,
          expiresAt: session.expiresAt,
        })
        .from(session)
        .where(eq(session.userId, userId))
        .orderBy(desc(session.createdAt));

      const sessions = rows.map((row: (typeof rows)[number]) => ({
        id: String(row.id),
        isCurrent: Boolean(currentToken) && String(row.token) === currentToken,
        userAgent: row.userAgent || null,
        ipAddress: row.ipAddress || null,
        createdAt:
          row.createdAt instanceof Date
            ? row.createdAt.toISOString()
            : undefined,
        expiresAt:
          row.expiresAt instanceof Date
            ? row.expiresAt.toISOString()
            : undefined,
      }));

      return c.superjson({ sessions });
    }),

    listDeviceAccounts: privateProcedure.get(async ({ ctx, c }) => {
      const rawHeaders = getRawHeaders(c);
      const currentUserId = String(ctx.session.user.id || "").trim();
      const currentToken = getSessionToken(ctx.session).trim();
      const currentName =
        String(
          ctx.session.user.name || ctx.session.user.email || "Account",
        ).trim() || "Account";
      const currentImage =
        typeof ctx.session.user.image === "string"
          ? ctx.session.user.image
          : "";

      const listResult = await auth.api
        .listDeviceSessions({
          headers: rawHeaders,
        })
        .catch(() => []);
      const deviceSessions = parseDeviceSessions(listResult);
      const accounts = buildDeviceAccounts({
        deviceSessions,
        currentUserId,
        currentToken,
        currentName,
        currentImage,
      });

      return c.superjson({ accounts });
    }),

    bootstrapDeviceSession: privateProcedure.post(async ({ ctx, c }) => {
      const rawHeaders = getRawHeaders(c);
      const currentUserId = String(ctx.session.user.id || "").trim();
      const currentToken = getSessionToken(ctx.session).trim();
      const currentName =
        String(
          ctx.session.user.name || ctx.session.user.email || "Account",
        ).trim() || "Account";
      const currentImage =
        typeof ctx.session.user.image === "string"
          ? ctx.session.user.image
          : "";

      const listResult = await auth.api
        .listDeviceSessions({
          headers: rawHeaders,
        })
        .catch(() => []);
      const deviceSessions = parseDeviceSessions(listResult);
      const existingAccounts = buildDeviceAccounts({
        deviceSessions,
        currentUserId,
        currentToken,
        currentName,
        currentImage,
      });

      if (existingAccounts.length >= MAX_DEVICE_ACCOUNTS) {
        throw new HTTPException(409, {
          message: `You can connect up to ${MAX_DEVICE_ACCOUNTS} accounts on this device`,
        });
      }

      const bootstrapResult = await deviceSessionAuthApi.bootstrapCurrentDeviceSession({
        headers: rawHeaders,
        returnHeaders: true,
      });

      if (bootstrapResult.headers instanceof Headers) {
        appendSetCookieHeaders(c, bootstrapResult.headers);
      }

      return c.superjson({ success: true });
    }),

    switchDeviceAccount: privateProcedure
      .input(switchDeviceAccountInputSchema)
      .post(async ({ ctx, input, c }) => {
        const targetUserId = String(input.userId || "").trim();
        if (!targetUserId) {
          throw new HTTPException(400, { message: "User id is required" });
        }

        const currentUserId = String(ctx.session.user.id || "").trim();
        if (targetUserId === currentUserId) {
          return c.superjson({
            success: true,
            switchedToUserId: currentUserId,
          });
        }

        const rawHeaders = getRawHeaders(c);
        const listResult = await auth.api
          .listDeviceSessions({
            headers: rawHeaders,
          })
          .catch(() => []);
        const deviceSessions = parseDeviceSessions(listResult);

        const target = deviceSessions.find(
          (entry) => String(entry?.user?.id || "").trim() === targetUserId,
        );
        const targetSessionToken = String(target?.session?.token || "").trim();

        if (!targetSessionToken) {
          throw new HTTPException(404, {
            message: "Connected account not found",
          });
        }

        const switchResult = (await auth.api.setActiveSession({
          headers: rawHeaders,
          body: {
            sessionToken: targetSessionToken,
          },
          returnHeaders: true,
        })) as { headers?: Headers; response?: unknown };

        if (switchResult.headers instanceof Headers) {
          appendSetCookieHeaders(c, switchResult.headers);
        }

        return c.superjson({
          success: true,
          switchedToUserId: targetUserId,
        });
      }),

    removeDeviceAccount: privateProcedure
      .input(removeDeviceAccountInputSchema)
      .post(async ({ ctx, input, c }) => {
        const targetUserId = String(input.userId || "").trim();
        if (!targetUserId) {
          throw new HTTPException(400, { message: "User id is required" });
        }

        const currentUserId = String(ctx.session.user.id || "").trim();
        if (targetUserId === currentUserId) {
          throw new HTTPException(400, {
            message: "Cannot remove the current active account",
          });
        }

        const rawHeaders = getRawHeaders(c);
        const listResult = await auth.api
          .listDeviceSessions({
            headers: rawHeaders,
          })
          .catch(() => []);
        const deviceSessions = parseDeviceSessions(listResult);

        const target = deviceSessions.find(
          (entry) => String(entry?.user?.id || "").trim() === targetUserId,
        );
        const targetSessionToken = String(target?.session?.token || "").trim();

        if (!targetSessionToken) {
          throw new HTTPException(404, {
            message: "Connected account not found",
          });
        }

        const revokeResult = await deviceSessionAuthApi.revokeDeviceSession({
          headers: rawHeaders,
          body: {
            sessionToken: targetSessionToken,
          },
          returnHeaders: true,
        });

        if (revokeResult.headers instanceof Headers) {
          appendSetCookieHeaders(c, revokeResult.headers);
        }

        return c.superjson({
          success: true,
          removedUserId: targetUserId,
        });
      }),

    revokeSession: privateProcedure
      .input(revokeSessionInputSchema)
      .post(async ({ ctx, input, c }) => {
        const userId = ctx.session.user.id;
        const currentToken = getSessionToken(ctx.session);

        const [target] = await ctx.db
          .select({ id: session.id, token: session.token })
          .from(session)
          .where(
            and(eq(session.id, input.sessionId), eq(session.userId, userId)),
          )
          .limit(1);

        if (!target) {
          throw new HTTPException(404, { message: "Session not found" });
        }

        const revokedCurrentSession =
          Boolean(currentToken) && String(target.token) === currentToken;

        await ctx.db.delete(session).where(eq(session.id, target.id));

        return c.superjson({ success: true, revokedCurrentSession });
      }),

    /** Saves the Appearance settings to the account, so they follow the person to other devices. */
    savePreferences: privateProcedure
      .input(savePreferencesInputSchema)
      .post(async ({ ctx, input, c }) => {
        const userId = ctx.session.user.id;
        const updatedAt = new Date();
        await ctx.db
          .insert(userPreference)
          .values({ userId, prefs: input.prefs, updatedAt })
          .onConflictDoUpdate({
            target: userPreference.userId,
            set: { prefs: input.prefs, updatedAt },
          });
        return c.json({ success: true });
      }),

    delete: privateProcedure
      .input(deleteAccountInputSchema)
      .post(async ({ ctx, c }) => {
        const userId = ctx.session.user.id;

        try {
          await deleteAccountAfterBillingCheck(userId);
        } catch (error) {
          if (error instanceof BillingConflictError || error instanceof BillingBusyError) {
            throw new HTTPException(409, { message: error.message });
          }
          throw error;
        }

        return c.json({ success: true });
      }),
  });
}

import type { BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";
import { getPasswordError } from "./password";
import { TWO_FACTOR_PASSWORD_REQUIRED } from "./codes";

export const passwordAuthentication = {
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // An emailed code would skip two-step sign-in, so accounts that have it use their password.
      const isCodeSignIn =
        ctx.path === "/sign-in/email-otp" ||
        (ctx.path === "/email-otp/send-verification-otp" && ctx.body?.type === "sign-in");
      if (isCodeSignIn) {
        const email = String(ctx.body?.email || "").trim().toLowerCase();
        const found = email ? await ctx.context.internalAdapter.findUserByEmail(email) : null;
        if ((found?.user as { twoFactorEnabled?: boolean | null } | undefined)?.twoFactorEnabled) {
          throw new APIError("FORBIDDEN", {
            code: TWO_FACTOR_PASSWORD_REQUIRED,
            message: "This account uses two-step sign-in. Use your password.",
          });
        }
        return;
      }

      const isPasswordOp =
        ctx.path === "/sign-up/email" ||
        ctx.path === "/change-password" ||
        ctx.path === "/set-password" ||
        ctx.path === "/reset-password" ||
        ctx.path === "/email-otp/reset-password";
      if (!isPasswordOp) return;
      const pwd = ctx.body?.password ?? ctx.body?.newPassword;
      const msg = getPasswordError(String(pwd || ""));
      if (msg) {
        throw new APIError("BAD_REQUEST", { message: msg });
      }
      if (ctx.path === "/change-password") {
        // Revoke every session in the after hook; do not create a replacement
        // session as Better Auth's revokeOtherSessions option would do.
        return {
          context: { body: { ...ctx.body, revokeOtherSessions: false } },
        };
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      const isPasswordChange =
        ctx.path === "/change-password" || ctx.path === "/set-password";
      const isPasswordReset =
        ctx.path === "/reset-password" ||
        ctx.path === "/email-otp/reset-password";
      if (!isPasswordChange && !isPasswordReset) return;
      if (!ctx.context.returned || isAPIError(ctx.context.returned)) return;

      if (isPasswordChange) {
        const userId = ctx.context.session?.user.id;
        if (!userId) throw new APIError("INTERNAL_SERVER_ERROR");
        // The current session must also expire after a credential change.
        await ctx.context.internalAdapter.deleteUserSessions(userId);
      }
      // Reset endpoints revoke sessions through revokeSessionsOnPasswordReset.
      deleteSessionCookie(ctx);
    }),
  },
} satisfies Pick<BetterAuthOptions, "emailAndPassword" | "hooks">;

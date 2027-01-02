"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Drawer } from "vaul";
import { toast } from "sonner";
import { authClient, TWO_FACTOR_PASSWORD_REQUIRED } from "@featul/auth/client";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { GoogleIcon, GitHubIcon, LoaderIcon, PasskeyIcon, ShieldIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useSocialAuth } from "@/hooks/useSocialAuth";
import { analyticsEvents, captureAnalyticsEvent } from "@/lib/posthog";
import { usePortalDataMaybe } from "./PortalDataProvider";

type Step = "start" | "code" | "password" | "two-step";

const RESEND_SECONDS = 30;

/** A quiet outlined row button: the sign-in methods. */
const methodClass = cn(
  "relative flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[10px] text-[15px] font-medium leading-5 transition-colors",
  "shadow-[inset_0_0_0_1px_#E3E2E0] active:bg-[#37352F]/[0.04] disabled:cursor-default disabled:opacity-60 dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] dark:active:bg-white/[0.05]",
  "focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-[17px] [&_svg]:shrink-0",
  notion.text,
);

const fieldClass = cn(
  "h-11 w-full rounded-[10px] bg-[#F7F7F5] px-3 text-[16px] leading-5 outline-none",
  "shadow-[inset_0_0_0_1px_#E3E2E0] placeholder:text-[#A5A29C] focus:shadow-[inset_0_0_0_1.5px_#2383E2]",
  "dark:bg-white/[0.055] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] dark:placeholder:text-[#5A5A5A] dark:focus:shadow-[inset_0_0_0_1.5px_#2383E2]",
  notion.text,
);

/** The portal's own primary button, a little taller for a thumb. */
const primaryClass = "h-11 w-full gap-2 rounded-[10px] text-[15px] font-semibold";

const linkClass = cn(
  "cursor-pointer rounded-md text-[13px] font-medium leading-[18px] focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60",
  notion.label,
);

function LastUsed() {
  return (
    <span className="pointer-events-none absolute top-3 right-2.5 flex h-5 items-center rounded-md bg-[#EDF3EC] px-[7px] text-xs font-medium leading-4 text-primary dark:bg-white/[0.08]">
      Last used
    </span>
  );
}

/** The workspace logo as the sheet's page icon, or its first letter on a tile. */
function WorkspaceMark({ name, logo }: { name: string; logo?: string | null }) {
  if (logo) {
    return <Image src={logo} alt="" width={44} height={44} className="size-11 rounded-[11px] object-cover" />;
  }
  return (
    <span
      aria-hidden
      className="flex size-11 items-center justify-center rounded-[11px] bg-primary text-xl font-semibold text-primary-foreground"
    >
      {name.trim()[0]?.toUpperCase() || "?"}
    </span>
  );
}

/**
 * Sign in on a phone: a bottom sheet in place of the dialog. Google, GitHub and passkey first,
 * then email, which sends a code. The code signs people in and makes an account for someone new,
 * so there is no separate sign-up. People with a password can still use it. Accounts with two-step
 * sign-in get no code (the server refuses it): password, then the authenticator code, all in the sheet.
 */
export default function SubdomainAuthSheet({
  open,
  onOpenChange,
  redirectTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectTo?: string;
}) {
  const router = useRouter();
  const portal = usePortalDataMaybe();
  const workspaceName = portal?.workspaceName || "Featul";
  const [step, setStep] = React.useState<Step>("start");
  const [email, setEmail] = React.useState("");
  const [code, setCode] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [resendIn, setResendIn] = React.useState(0);
  const [lastUsed, setLastUsed] = React.useState<string | null>(null);
  // The account has two-step sign-in, so email codes are off for it.
  const [twoStep, setTwoStep] = React.useState(false);
  const [authCode, setAuthCode] = React.useState("");
  const [useBackup, setUseBackup] = React.useState(false);
  const [trustDevice, setTrustDevice] = React.useState(true);
  const { redirect } = useAuthRedirect(redirectTo);
  const { onGoogle, onGithub } = useSocialAuth({
    redirect,
    setIsLoading,
    setError,
    errorMessages: { google: "Failed to sign in with Google", github: "Failed to sign in with GitHub" },
  });

  React.useEffect(() => {
    if (!open) return;
    setLastUsed(authClient.getLastUsedLoginMethod());
  }, [open]);

  // Start over each time it opens, keeping the email they typed.
  React.useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => {
      setStep("start");
      setCode("");
      setPassword("");
      setTwoStep(false);
      setAuthCode("");
      setUseBackup(false);
      setError("");
      setIsLoading(false);
    }, 300);
    return () => window.clearTimeout(t);
  }, [open]);

  React.useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  const trimmed = email.trim();

  const finish = (method: "email-otp" | "email" | "passkey") => {
    captureAnalyticsEvent(analyticsEvents.authMethodUsed, { method, intent: "sign_in", stage: "completed" });
    captureAnalyticsEvent(analyticsEvents.signInCompleted, { method });
    toast.success("Signed in");
    onOpenChange(false);
    router.refresh();
  };

  const sendCode = async () => {
    if (!trimmed) return;
    setIsLoading(true);
    setError("");
    try {
      const res = await authClient.emailOtp.sendVerificationOtp({ email: trimmed, type: "sign-in" });
      if (res?.error) {
        if (res.error.code === TWO_FACTOR_PASSWORD_REQUIRED) {
          setTwoStep(true);
          setPassword("");
          setStep("password");
          return;
        }
        setError(res.error.message || "Couldn't send the code");
        return;
      }
      captureAnalyticsEvent(analyticsEvents.authMethodUsed, { method: "email-otp", intent: "sign_in", stage: "started" });
      setCode("");
      setStep("code");
      setResendIn(RESEND_SECONDS);
    } catch {
      setError("Couldn't send the code");
    } finally {
      setIsLoading(false);
    }
  };

  const verifyCode = async (otp: string) => {
    if (otp.length !== 6 || isLoading) return;
    setIsLoading(true);
    setError("");
    try {
      const res = await authClient.signIn.emailOtp({
        email: trimmed,
        otp,
        // Only used when the code makes a new account, the same name sign-up gives.
        name: trimmed.split("@")[0] || trimmed,
      });
      if (res?.error) {
        setError(res.error.message || "That code didn't work");
        setCode("");
        return;
      }
      finish("email-otp");
    } catch {
      setError("That code didn't work");
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithPassword = async () => {
    if (!trimmed || !password) return;
    setIsLoading(true);
    setError("");
    try {
      await authClient.signIn.email(
        { email: trimmed, password, callbackURL: redirect },
        {
          onError: async (ctx) => {
            // Not verified yet: a sign-in code verifies the address too.
            if (ctx.error.status === 403) {
              await sendCode();
              return;
            }
            setError(ctx.error.message);
          },
          onSuccess: (ctx) => {
            if ((ctx as { data?: { twoFactorRedirect?: boolean } })?.data?.twoFactorRedirect) {
              setTwoStep(true);
              setAuthCode("");
              setUseBackup(false);
              setStep("two-step");
              return;
            }
            finish("email");
          },
        },
      );
    } finally {
      setIsLoading(false);
    }
  };

  const verifyTwoStep = async (value: string) => {
    const code = value.trim();
    if (isLoading || (useBackup ? !code : code.length !== 6)) return;
    setIsLoading(true);
    setError("");
    try {
      const res = useBackup
        ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice })
        : await authClient.twoFactor.verifyTotp({ code, trustDevice });
      if (res?.error) {
        setError(res.error.message || (useBackup ? "That backup code didn't work" : "That code didn't work"));
        setAuthCode("");
        return;
      }
      finish("email");
    } catch {
      setError(useBackup ? "That backup code didn't work" : "That code didn't work");
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithPasskey = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await authClient.signIn.passkey();
      if (res?.error) {
        setError(res.error.message || "Failed to sign in with passkey");
        return;
      }
      finish("passkey");
    } catch {
      setError("Failed to sign in with passkey");
    } finally {
      setIsLoading(false);
    }
  };

  const errorLine = error ? (
    <p role="alert" className="m-0 text-center text-[13px] leading-[18px] text-[#E03E3E]">
      {error}
    </p>
  ) : null;

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Drawer.Content
          aria-describedby={undefined}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[18px] bg-background outline-none",
            "shadow-[0_-8px_30px_rgba(15,15,15,0.1)]",
            notion.font,
          )}
        >
          <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-[#E3E2E0] dark:bg-white/15" />

          <div className="overflow-y-auto px-5 pb-[max(30px,env(safe-area-inset-bottom))]">
            {step === "start" ? (
              <>
                <div className="flex flex-col items-center gap-2.5 py-[22px] text-center">
                  <WorkspaceMark name={workspaceName} logo={portal?.workspaceLogo} />
                  <div className="flex flex-col gap-1">
                    <Drawer.Title className={cn("m-0 text-[22px] font-bold leading-7 tracking-[-0.02em]", notion.text)}>
                      Sign in to {workspaceName}
                    </Drawer.Title>
                    <p className={cn("m-0 text-sm leading-5", notion.label)}>
                      Vote, comment and follow the ideas you care about.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button type="button" className={methodClass} onClick={onGoogle} disabled={isLoading}>
                    <GoogleIcon />
                    Continue with Google
                    {lastUsed === "google" ? <LastUsed /> : null}
                  </button>
                  <button type="button" className={methodClass} onClick={onGithub} disabled={isLoading}>
                    <GitHubIcon />
                    Continue with GitHub
                    {lastUsed === "github" ? <LastUsed /> : null}
                  </button>
                  <button type="button" className={methodClass} onClick={signInWithPasskey} disabled={isLoading}>
                    <PasskeyIcon />
                    Sign in with a passkey
                    {lastUsed === "passkey" ? <LastUsed /> : null}
                  </button>
                </div>

                <form
                  className={cn("mt-[18px] flex flex-col gap-2 border-t pt-[18px]", notion.divider)}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendCode();
                  }}
                >
                  <label htmlFor="portal-auth-email" className={cn("flex items-center gap-2 text-[13px] font-medium leading-[18px]", notion.label)}>
                    Email
                    {lastUsed === "email" || lastUsed === "email-otp" ? (
                      <span className="flex h-5 items-center rounded-md bg-[#EDF3EC] px-[7px] text-xs font-medium leading-4 text-primary dark:bg-white/[0.08]">
                        Last used
                      </span>
                    ) : null}
                  </label>
                  <input
                    id="portal-auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={fieldClass}
                  />
                  <Button type="submit" className={cn(primaryClass, "mt-1")} disabled={isLoading || !trimmed}>
                    {isLoading ? <LoaderIcon className="size-4 animate-spin" /> : null}
                    Continue
                  </Button>
                  {errorLine}
                  <p className={cn("m-0 pt-2.5 text-center text-[13px] leading-[18px]", notion.faint)}>
                    New here? Continuing with email makes your account.
                  </p>
                </form>
              </>
            ) : step === "code" ? (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void verifyCode(code);
                }}
              >
                <div className="flex flex-col items-center gap-1 py-[22px] text-center">
                  <Drawer.Title className={cn("m-0 text-[22px] font-bold leading-7 tracking-[-0.02em]", notion.text)}>
                    Check your email
                  </Drawer.Title>
                  <p className={cn("m-0 text-sm leading-5", notion.label)}>
                    We sent a 6-digit code to <span className={cn("font-medium", notion.text)}>{trimmed}</span>
                  </p>
                </div>
                <label htmlFor="portal-auth-code" className={cn("text-[13px] font-medium leading-[18px]", notion.label)}>
                  Sign-in code
                </label>
                <input
                  id="portal-auth-code"
                  autoFocus
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => {
                    const next = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setCode(next);
                    if (next.length === 6) void verifyCode(next);
                  }}
                  className={cn(fieldClass, "text-center indent-[0.5em] text-[22px] font-semibold tracking-[0.5em] placeholder:font-normal")}
                />
                <Button type="submit" className={cn(primaryClass, "mt-1")} disabled={isLoading || code.length !== 6}>
                  {isLoading ? <LoaderIcon className="size-4 animate-spin" /> : null}
                  Sign in
                </Button>
                {errorLine}
                <div className="flex items-center justify-between pt-2.5">
                  <button type="button" className={linkClass} onClick={() => setStep("start")}>
                    Use another email
                  </button>
                  <button type="button" className={linkClass} onClick={() => void sendCode()} disabled={isLoading || resendIn > 0}>
                    {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                  </button>
                </div>
                <button
                  type="button"
                  className={cn(linkClass, "self-center pt-3")}
                  onClick={() => {
                    setError("");
                    setStep("password");
                  }}
                >
                  Use a password instead
                </button>
              </form>
            ) : step === "password" ? (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void signInWithPassword();
                }}
              >
                <div className="flex flex-col items-center gap-1 py-[22px] text-center">
                  <Drawer.Title className={cn("m-0 text-[22px] font-bold leading-7 tracking-[-0.02em]", notion.text)}>
                    Enter your password
                  </Drawer.Title>
                  <p className={cn("m-0 text-sm leading-5", notion.label)}>
                    Signing in as <span className={cn("font-medium", notion.text)}>{trimmed}</span>
                  </p>
                </div>
                {twoStep ? (
                  <div className="mb-2.5 flex items-start gap-2.5 rounded-[10px] bg-[#F1F1EF] p-3 dark:bg-white/[0.055]">
                    <ShieldIcon className="mt-px size-[18px] shrink-0 text-[#448361]" />
                    <p className={cn("m-0 text-sm leading-5", notion.text)}>
                      Your account has two-step sign-in, so email codes are off. Use your password, then your authenticator app.
                    </p>
                  </div>
                ) : null}
                <div className="flex items-center justify-between">
                  <label htmlFor="portal-auth-password" className={cn("text-[13px] font-medium leading-[18px]", notion.label)}>
                    Password
                  </label>
                  <Link href="/auth/forgot" className={linkClass}>
                    Forgot?
                  </Link>
                </div>
                <input
                  id="portal-auth-password"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={fieldClass}
                />
                <Button type="submit" className={cn(primaryClass, "mt-1")} disabled={isLoading || !password}>
                  {isLoading ? <LoaderIcon className="size-4 animate-spin" /> : null}
                  {twoStep ? "Continue" : "Sign in"}
                </Button>
                {errorLine}
                {twoStep ? (
                  <button type="button" className={cn(linkClass, "self-center pt-3")} onClick={() => setStep("start")}>
                    Use another email
                  </button>
                ) : (
                  <button type="button" className={cn(linkClass, "self-center pt-3")} onClick={() => void sendCode()} disabled={isLoading}>
                    Email me a code instead
                  </button>
                )}
              </form>
            ) : (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void verifyTwoStep(authCode);
                }}
              >
                <div className="flex flex-col items-center gap-1 py-[22px] text-center">
                  <Drawer.Title className={cn("m-0 text-[22px] font-bold leading-7 tracking-[-0.02em]", notion.text)}>
                    Two-step sign-in
                  </Drawer.Title>
                  <p className={cn("m-0 text-sm leading-5", notion.label)}>
                    {useBackup
                      ? "Enter one of the backup codes you saved."
                      : "Enter the 6-digit code from your authenticator app."}
                  </p>
                </div>
                <label htmlFor="portal-auth-two-step" className={cn("text-[13px] font-medium leading-[18px]", notion.label)}>
                  {useBackup ? "Backup code" : "Authenticator code"}
                </label>
                {useBackup ? (
                  <input
                    key="backup"
                    id="portal-auth-two-step"
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="xxxxx-xxxxx"
                    value={authCode}
                    onChange={(e) => setAuthCode(e.target.value)}
                    className={cn(fieldClass, "text-center font-medium tracking-[0.08em]")}
                  />
                ) : (
                  <input
                    key="totp"
                    id="portal-auth-two-step"
                    autoFocus
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="000000"
                    value={authCode}
                    onChange={(e) => {
                      const next = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setAuthCode(next);
                      if (next.length === 6) void verifyTwoStep(next);
                    }}
                    className={cn(fieldClass, "text-center indent-[0.5em] text-[22px] font-semibold tracking-[0.5em] placeholder:font-normal")}
                  />
                )}
                <label className={cn("flex cursor-pointer items-center gap-2.5 py-1.5 text-sm leading-5", notion.text)}>
                  <input
                    type="checkbox"
                    checked={trustDevice}
                    onChange={(e) => setTrustDevice(e.target.checked)}
                    className="size-[18px] shrink-0 cursor-pointer rounded-[5px] accent-[#2383E2]"
                  />
                  Trust this phone for 30 days
                </label>
                <Button
                  type="submit"
                  className={cn(primaryClass, "mt-1")}
                  disabled={isLoading || (useBackup ? !authCode.trim() : authCode.length !== 6)}
                >
                  {isLoading ? <LoaderIcon className="size-4 animate-spin" /> : null}
                  Sign in
                </Button>
                {errorLine}
                <div className="flex items-center justify-between pt-2.5">
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => {
                      setError("");
                      setStep("password");
                    }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => {
                      setError("");
                      setAuthCode("");
                      setUseBackup((b) => !b);
                    }}
                  >
                    {useBackup ? "Use the authenticator app" : "Use a backup code"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

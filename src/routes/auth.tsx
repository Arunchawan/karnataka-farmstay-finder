import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import logo from "@/assets/farmstay-logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

type Mode = "sign-in" | "sign-up" | "forgot";

const emailSchema = z.string().trim().email({ message: "Enter a valid email address" }).max(255);
const passwordSchema = z
  .string()
  .min(8, { message: "Password needs at least 8 characters" })
  .max(72, { message: "Password must be under 72 characters" });
const nameSchema = z.string().trim().min(1, { message: "Enter your name" }).max(100);

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const target = search["redirect"];
    return typeof target === "string" && target.startsWith("/") && !target.startsWith("//")
      ? { redirect: target }
      : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in — FarmStay AI" },
      {
        name: "description",
        content: "Sign in with your email to request farm stay bookings and follow their status.",
      },
      { property: "og:title", content: "Sign in — FarmStay AI" },
      {
        property: "og:description",
        content: "Sign in with your email to request farm stay bookings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const target = search.redirect ?? "/";
  useEffect(() => {
    if (user) router.history.replace(target);
  }, [user, router, target]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0]?.message ?? "Enter a valid email address");
      return;
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsedEmail.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) throw resetError;
        setNotice("If that email has an account, a link to set a new password is on its way.");
        return;
      }

      const parsedPassword = passwordSchema.safeParse(password);
      if (!parsedPassword.success) {
        setError(parsedPassword.error.issues[0]?.message ?? "Enter a password");
        return;
      }

      if (mode === "sign-up") {
        const parsedName = nameSchema.safeParse(fullName);
        if (!parsedName.success) {
          setError(parsedName.error.issues[0]?.message ?? "Enter your name");
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: parsedEmail.data,
          password: parsedPassword.data,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: parsedName.data },
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice(
            "Check your email and open the confirmation link. Then come back and sign in.",
          );
        }
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsedEmail.data,
        password: parsedPassword.data,
      });
      if (signInError) throw signInError;
      toast.success("Signed in");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const heading =
    mode === "sign-in" ? "Welcome back" : mode === "sign-up" ? "Create your account" : "Reset password";

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-10 sm:py-16">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <img src={logo} alt="" width={48} height={48} className="size-12 rounded-xl" />
        <h1 className="mt-4 text-2xl font-semibold">{heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "forgot"
            ? "Enter your email and we will send a link to set a new password."
            : "Use your email to request bookings and see their status."}
        </p>

        {notice ? (
          <div className="mt-6 space-y-4">
            <p className="flex gap-3 rounded-xl bg-accent p-4 text-sm text-accent-foreground">
              <MailCheck className="size-5 shrink-0" />
              <span>{notice}</span>
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setNotice(null);
                setMode("sign-in");
              }}
            >
              Back to sign in
            </Button>
          </div>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-6 space-y-4">
            {mode === "sign-up" ? (
              <div className="space-y-1.5">
                <Label htmlFor="full-name">Name</Label>
                <Input
                  id="full-name"
                  autoComplete="name"
                  maxLength={100}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                maxLength={255}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            {mode !== "forgot" ? (
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "sign-in" ? (
                    <button
                      type="button"
                      className="text-xs font-medium text-primary hover:underline"
                      onClick={() => {
                        setError(null);
                        setMode("forgot");
                      }}
                    >
                      Forgot password?
                    </button>
                  ) : null}
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "sign-in"
                  ? "Sign in"
                  : mode === "sign-up"
                    ? "Create account"
                    : "Send reset link"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              {mode === "sign-in" ? "New here? " : "Already have an account? "}
              <button
                type="button"
                className="font-semibold text-primary hover:underline"
                onClick={() => {
                  setError(null);
                  setMode(mode === "sign-in" ? "sign-up" : "sign-in");
                }}
              >
                {mode === "sign-in" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </form>
        )}
      </div>
      <Link to="/" className="mt-6 text-center text-sm text-muted-foreground hover:text-foreground">
        Back to farm stays
      </Link>
    </main>
  );
}

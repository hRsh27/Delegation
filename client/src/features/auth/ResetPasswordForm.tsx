import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router";
import { Input, Button } from "../../components";
import { resetPasswordCodeSchema, resetPasswordSchema, type ResetPasswordCodeFields, type ResetPasswordFields } from "./Schemas";
import { useForgotPasswordMutation, useResetPasswordMutation, useResetPasswordWithCodeMutation } from "./hooks";
import { AuthShell } from "./AuthShell";
import { PasswordToggle } from "./PasswordToggle";
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from "./authStyles";

const resetSubtitle = (token: string | null, email: string) => {
  if (token) return "Enter a new password for your account.";
  return email ? `We sent a 6-digit code to ${email}. Enter it with your new password.` : "Enter your email, the 6-digit code we emailed you, and your new password.";
};

const RESEND_SECONDS = 30;

const CodeForm = ({ initialEmail }: { initialEmail: string }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(initialEmail ? RESEND_SECONDS : 0);
  const mutation = useResetPasswordWithCodeMutation();
  const resend = useForgotPasswordMutation();

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<ResetPasswordCodeFields>({
    resolver: zodResolver(resetPasswordCodeSchema),
    defaultValues: { email: initialEmail },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sendAgain = async () => {
    if (!(await trigger("email"))) return;
    resend.mutate({ email: getValues("email").trim().toLowerCase() }, { onSuccess: () => setCooldown(RESEND_SECONDS) });
  };

  return (
    <form
      onSubmit={handleSubmit((d) => mutation.mutate({ email: d.email.trim().toLowerCase(), code: d.code.trim(), password: d.password }))}
      className="flex flex-col gap-3"
      noValidate
    >
      <Input
        id="email"
        label="Email address"
        type="email"
        placeholder="you@company.com"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />

      <div className="flex flex-col gap-1">
        <Input
          id="code"
          label="6-digit code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          className="tracking-[0.4em] font-semibold tabular-nums"
          error={errors.code?.message}
          {...register("code")}
        />
        <button
          type="button"
          onClick={() => void sendAgain()}
          disabled={cooldown > 0 || resend.isPending}
          className="inline-flex min-h-11 items-center self-end px-1 font-display t-meta font-semibold text-primary-600 hover:text-primary-500 disabled:text-text-light disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {resend.isPending ? "Sending..." : cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
        </button>
      </div>

      <Input
        id="password"
        label="New password"
        type={showPassword ? "text" : "password"}
        placeholder="••••••••"
        autoComplete="new-password"
        error={errors.password?.message}
        suffix={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
        {...register("password")}
      />

      <Input
        id="confirmPassword"
        label="Confirm new password"
        type={showPassword ? "text" : "password"}
        placeholder="••••••••"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        suffix={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
        {...register("confirmPassword")}
      />

      {mutation.isError && (
        <p role="alert" className="t-meta text-danger text-center">
          {mutation.error instanceof Error ? mutation.error.message : "Couldn't set the password. Try again."}
        </p>
      )}

      <Button type="submit" variant="primary" size="md" isLoading={mutation.isPending} className={AUTH_SUBMIT_CLASS}>
        Set password
      </Button>

      <Link to="/login" className={`${AUTH_LINK_CLASS} text-text-muted hover:text-text`}>
        Back to sign in
      </Link>
    </form>
  );
};

const LinkForm = ({ token }: { token: string }) => {
  const [showPassword, setShowPassword] = useState(false);
  const mutation = useResetPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFields>({
    resolver: zodResolver(resetPasswordSchema),
  });

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate({ token, password: d.password }))} className="flex flex-col gap-3" noValidate>
      <Input
        id="password"
        label="New password"
        type={showPassword ? "text" : "password"}
        placeholder="••••••••"
        autoComplete="new-password"
        error={errors.password?.message}
        suffix={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
        {...register("password")}
      />
      <Input
        id="confirmPassword"
        label="Confirm new password"
        type={showPassword ? "text" : "password"}
        placeholder="••••••••"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        suffix={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
        {...register("confirmPassword")}
      />
      {mutation.isError && (
        <p role="alert" className="t-meta text-danger text-center">
          {mutation.error instanceof Error ? mutation.error.message : "Failed to reset password."}
        </p>
      )}
      <Button type="submit" variant="primary" size="md" isLoading={mutation.isPending} className={AUTH_SUBMIT_CLASS}>
        Reset password
      </Button>
    </form>
  );
};

export const ResetPasswordForm = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email") ?? "";

  return (
    <AuthShell title={token ? "Choose a new password" : "Set your password"} subtitle={resetSubtitle(token, email)}>
      {token ? <LinkForm token={token} /> : <CodeForm initialEmail={email} />}
    </AuthShell>
  );
};

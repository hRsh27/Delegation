import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import { Input, Button } from "../../components";
import { loginSchema, type LoginFields } from "./Schemas";
import { useLoginMutation } from "./hooks";
import { LoginCodeStep } from "./LoginCodeStep";
import { readDeviceToken } from "../../lib/adminDevice";
import { AuthShell } from "./AuthShell";
import { PasswordToggle } from "./PasswordToggle";
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from "./authStyles";

export const LoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const mutation = useLoginMutation();
  const [pendingCode, setPendingCode] = useState<{ challenge: string; emailHint: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
  });

  const submit = handleSubmit((d) =>
    mutation.mutate(
      { ...d, deviceToken: readDeviceToken() },
      { onSuccess: (result) => { if ("codeRequired" in result) setPendingCode({ challenge: result.challenge, emailHint: result.emailHint }); } },
    ),
  );

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your account to continue.">
      {pendingCode ? (
        <LoginCodeStep challenge={pendingCode.challenge} emailHint={pendingCode.emailHint} onBack={() => { setPendingCode(null); mutation.reset(); }} />
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <Input
            id="email"
            label="Email address"
            type="email"
            inputMode="email"
            placeholder="you@company.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <div className="flex flex-col gap-1">
            <Input
              id="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
              suffix={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
              {...register("password")}
            />
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <Link to="/reset-password" className={`${AUTH_LINK_CLASS} text-text-muted hover:text-text`}>
                Have a code? Set password
              </Link>
              <Link to="/forgot-password" className={`${AUTH_LINK_CLASS} text-primary-600 hover:text-primary-500`}>
                Forgot password?
              </Link>
            </div>
          </div>

          {mutation.isError && (
            <p role="alert" className="t-meta text-center text-danger">
              {mutation.error instanceof Error ? mutation.error.message : "Login failed. Please try again."}
            </p>
          )}

          <Button type="submit" variant="primary" size="md" isLoading={mutation.isPending} className={AUTH_SUBMIT_CLASS}>
            Sign in
          </Button>

          <p className="flex flex-wrap items-center justify-center gap-x-1.5 border-t border-border/60 pt-3 t-meta text-text-muted">
            New here?
            <Link to="/request-access" className={`${AUTH_LINK_CLASS} font-semibold text-primary-600 hover:text-primary-500`}>
              Request access
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

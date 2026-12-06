import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import { Input, Button } from "../../components";
import { forgotPasswordSchema, type ForgotPasswordFields } from "./Schemas";
import { useForgotPasswordMutation } from "./hooks";
import { AuthShell } from "./AuthShell";
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from "./authStyles";

export const ForgotPasswordForm = () => {
  const mutation = useForgotPasswordMutation();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFields>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email. We will send you a 6-digit code.">
          <form
            onSubmit={handleSubmit(d => mutation.mutate(d, { onSuccess: () => navigate(`/reset-password?email=${encodeURIComponent(d.email.trim().toLowerCase())}`) }))}
            className="flex flex-col gap-3"
            noValidate
          >
            <Input
              id="email"
              label="Email address"
              type="email"
              placeholder="you@company.com"
              inputMode="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={mutation.isPending}
              className={AUTH_SUBMIT_CLASS}
            >
              Send code
            </Button>

            <Link to="/reset-password" className={`${AUTH_LINK_CLASS} text-primary-600 hover:text-primary-500`}>
              I already have a code
            </Link>
            <Link to="/login" className={`${AUTH_LINK_CLASS} text-text-muted hover:text-text`}>
              Back to sign in
            </Link>
          </form>
    </AuthShell>
  );
};

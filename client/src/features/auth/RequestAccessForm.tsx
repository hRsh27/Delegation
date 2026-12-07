import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import { MailCheck } from "lucide-react";
import { Input, Button, Textarea } from "../../components";
import { requestAccessSchema, type RequestAccessFields } from "./Schemas";
import { useRequestAccessMutation } from "./hooks";
import { AuthShell } from "./AuthShell";
import { PasswordToggle } from "./PasswordToggle";
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from "./authStyles";

const optional = (value: string) => value.trim() || undefined;

const SentNotice = ({ email }: { email: string }) => (
  <div className="flex flex-col gap-4">
    <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/10 p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success text-white" aria-hidden="true">
        <MailCheck size={18} strokeWidth={2.25} />
      </span>
      <p className="t-meta font-display font-medium leading-relaxed text-text-secondary">
        Your request is with an admin. We will email <span className="font-semibold text-text">{email}</span> once it is approved. Then sign in with the password you just chose.
      </p>
    </div>
    <Link to="/login" className={`${AUTH_LINK_CLASS} text-primary-600 hover:text-primary-500`}>
      Back to sign in
    </Link>
  </div>
);

export const RequestAccessForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const mutation = useRequestAccessMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RequestAccessFields>({
    resolver: zodResolver(requestAccessSchema),
    defaultValues: { firstName: "", lastName: "", email: "", phone: "", note: "", password: "", confirmPassword: "" },
  });

  const submit = handleSubmit((d) => {
    const email = d.email.trim().toLowerCase();
    mutation.mutate(
      { firstName: d.firstName.trim(), lastName: optional(d.lastName), email, phone: optional(d.phone), note: optional(d.note), password: d.password },
      { onSuccess: () => setSentTo(email) },
    );
  });

  if (sentTo) {
    return (
      <AuthShell title="Request sent" subtitle="Thanks. Nothing else to do for now.">
        <SentNotice email={sentTo} />
      </AuthShell>
    );
  }

  const toggle = <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />;

  return (
    <AuthShell title="Request access" subtitle="Tell us who you are. An admin checks every request before the account opens.">
      <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input id="firstName" label="First name" autoComplete="given-name" error={errors.firstName?.message} {...register("firstName")} />
          <Input id="lastName" label="Last name" autoComplete="family-name" error={errors.lastName?.message} {...register("lastName")} />
        </div>
        <Input id="email" label="Work email" type="email" inputMode="email" placeholder="you@company.com" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Input id="phone" label="Mobile number (optional)" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" error={errors.phone?.message} {...register("phone")} />
        <Input
          id="password"
          label="Choose a password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          error={errors.password?.message}
          suffix={toggle}
          {...register("password")}
        />
        <Input
          id="confirmPassword"
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Textarea id="note" label="Your store, department or manager (optional)" rows={2} error={errors.note?.message} {...register("note")} />

        {mutation.isError && (
          <p role="alert" className="t-meta text-center text-danger">
            {mutation.error instanceof Error ? mutation.error.message : "Could not send the request. Try again."}
          </p>
        )}

        <Button type="submit" variant="primary" size="md" isLoading={mutation.isPending} className={AUTH_SUBMIT_CLASS}>
          Send request
        </Button>

        <p className="flex flex-wrap items-center justify-center gap-x-1.5 border-t border-border/60 pt-3 t-meta text-text-muted">
          Already have an account?
          <Link to="/login" className={`${AUTH_LINK_CLASS} font-semibold text-primary-600 hover:text-primary-500`}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

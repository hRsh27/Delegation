import { Check } from "lucide-react"
import type { ExternalToast } from "sonner"

/** The dark bar that says a decision is made and can still be undone. Doubled selectors win over the look every toast has. */
export const UNDO_TOAST: Pick<ExternalToast, "icon" | "classNames"> = {
  icon: <Check className="size-4" aria-hidden="true" />,
  classNames: {
    toast: "[&&]:!border-transparent [&&]:!bg-primary-900 dark:[&&]:!border-border dark:[&&]:!bg-surface-active",
    icon: "[&&]:!size-4 !text-white",
    title: "[&&]:!font-semibold [&&]:!text-white",
    actionButton: "[&&]:!bg-transparent [&&]:!px-2 [&&]:!text-primary-200 hover:[&&]:!bg-white/10 hover:[&&]:!text-white",
    closeButton: "[&&]:!hidden",
  },
}

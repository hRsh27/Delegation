export const UnreadDot = ({ label }: { label: string }) => (
  <span className="size-2.5 rounded-full bg-priority-medium">
    <span className="sr-only">{label}</span>
  </span>
);

import { STATUS_META } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`status status-${meta.tone}`}>
      <span aria-hidden>{meta.emoji}</span> {meta.label}
    </span>
  );
}

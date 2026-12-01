// Form fields in the iOS style: filled rows inside a grouped card, no outlined boxes.
// Each row has a visible label (so no input is ever unlabelled), the input below it, and
// an error in red with an icon under the card. Use <FieldGroup> around one or more <Field>s.
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function FieldGroup({ children, footer, className }: { children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="group-list overflow-hidden rounded-card bg-surface shadow-card">{children}</div>
      {footer}
    </div>
  );
}

export function FieldError({ id, inset = true, children }: { id?: string; inset?: boolean; children: ReactNode }) {
  return (
    <p id={id} className={cn("flex items-center gap-1 text-footnote text-danger-text", inset && "px-4")}>
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      {children}
    </p>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string | null;
};

export function Field({ label, hint, error, className, id, ...props }: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className={cn("field-row flex flex-col px-4 py-2 focus-within:bg-surface2", className)}>
      <label htmlFor={inputId} className="text-footnote text-muted">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className="min-h-tap w-full bg-transparent text-body text-text outline-none placeholder:text-muted"
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="pb-1 text-footnote text-muted">
          {hint}
        </p>
      )}
      {error && (
        <div className="pb-1">
          <FieldError id={errorId} inset={false}>
            {error}
          </FieldError>
        </div>
      )}
    </div>
  );
}

"use client";
// The host PIN form. Errors are shown inline; a wrong PIN never reveals anything else.
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { logInHost, type ActionResult } from "@/features/room/host-actions";

export function PinForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(logInHost, null);
  return (
    <main className="theme-dark flex min-h-dvh items-center justify-center bg-bg p-8 text-text">
      <form action={action} className="flex w-full max-w-sm flex-col gap-5">
        <div className="px-4">
          <h1 className="text-large-title">Host screen</h1>
          <p className="text-body text-muted">Enter the host PIN to open the projector view.</p>
        </div>
        <FieldGroup>
          <Field
            label="Host PIN"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            required
            autoFocus
            error={state && !state.ok ? state.error : null}
          />
        </FieldGroup>
        <Button type="submit" capsule busy={pending} busyLabel="Checking…" className="sm:w-full">
          Open host screen
        </Button>
      </form>
    </main>
  );
}

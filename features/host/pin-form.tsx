"use client";
// The host sign-in: the host PIN, in the same mobile layout as the rest of the app.
// Errors are shown inline; a wrong PIN never reveals anything else.
import { useActionState } from "react";
import { AppScreen } from "@/components/ui/app-screen";
import { Brand } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { logInHost, type ActionResult } from "@/features/room/host-actions";

export function PinForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(logInHost, null);
  return (
    <AppScreen className="justify-center gap-8">
      <Brand size="lg" />
      <form action={action} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1 px-1">
          <h1 className="text-title1 font-bold">Host sign in</h1>
          <p className="text-subhead text-muted">Enter your host PIN to plan a trip and invite friends.</p>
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
          Sign in
        </Button>
      </form>
    </AppScreen>
  );
}

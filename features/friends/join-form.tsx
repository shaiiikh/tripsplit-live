"use client";
// Join the trip: first name and an emoji from a fixed set of 24. The same zod rules run
// here for instant feedback and again on the server. Enter submits; the button shows
// "Joining…" and ignores extra taps while it works.
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Banner } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { joinRoom, type PhoneResult } from "./actions";
import { EMOJIS, nameProblem } from "./name";

export function JoinForm({ code, onJoined }: { code: string; onJoined: () => void }) {
  const [state, action, pending] = useActionState<PhoneResult | null, FormData>(joinRoom, null);
  const [emoji, setEmoji] = useState<string>(EMOJIS[0]);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.ok) onJoined();
  }, [state, onJoined]);

  const serverError = state && !state.ok ? state : null;

  return (
    <form
      action={action}
      onSubmit={(event) => {
        const name = new FormData(event.currentTarget).get("firstName");
        const problem = nameProblem(String(name ?? ""));
        if (problem) {
          event.preventDefault();
          setNameError(problem);
        } else {
          setNameError(null);
        }
      }}
      className="flex flex-col gap-6"
    >
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="emoji" value={emoji} />
      {serverError && serverError.field !== "firstName" && <Banner tone="danger">{serverError.error}</Banner>}
      <FieldGroup>
        <Field
          label="Your first name"
          name="firstName"
          autoComplete="given-name"
          enterKeyHint="go"
          placeholder="Ayesha"
          required
          error={nameError ?? (serverError?.field === "firstName" ? serverError.error : null)}
        />
      </FieldGroup>

      <fieldset className="flex flex-col gap-2">
        <legend className="px-4 pb-2 text-footnote uppercase text-muted">Pick your emoji</legend>
        <div className="grid grid-cols-6 gap-2 rounded-card bg-surface p-3">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={emoji === e}
              aria-label={`Emoji ${e}`}
              onClick={() => setEmoji(e)}
              className={cn(
                "flex aspect-square min-h-tap items-center justify-center rounded-button text-title2 transition-transform duration-press active:scale-95",
                emoji === e ? "bg-accent-soft outline outline-2 outline-accent" : "bg-transparent",
              )}
            >
              {e}
            </button>
          ))}
        </div>
        {!emoji && <FieldError>Pick an emoji.</FieldError>}
      </fieldset>

      <Button type="submit" capsule busy={pending} busyLabel="Joining…" className="sm:w-full">
        Join the trip
      </Button>
    </form>
  );
}

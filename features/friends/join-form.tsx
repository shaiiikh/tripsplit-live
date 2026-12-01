"use client";
// Sign up and join: first name and an emoji from a fixed set of 24 (Fluent 3D images).
// No email, phone or password: the phone keeps its own sign-in, and the name and emoji
// are remembered on this phone only, so the next trip is one tap. The same zod rules run
// here for instant feedback and again on the server.
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmojiImage } from "@/components/ui/emoji-image";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Banner } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { joinRoom, type PhoneResult } from "./actions";
import { EMOJIS, nameProblem } from "./name";

const PROFILE_KEY = "tsl-profile";

function readProfile(): { name: string; emoji: string } | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null") as { name?: unknown; emoji?: unknown } | null;
    if (p && typeof p.name === "string" && typeof p.emoji === "string" && (EMOJIS as readonly string[]).includes(p.emoji)) return { name: p.name.slice(0, 40), emoji: p.emoji };
  } catch {}
  return null;
}

export function JoinForm({ code, onJoined }: { code: string; onJoined: () => void }) {
  const [state, action, pending] = useActionState<PhoneResult | null, FormData>(joinRoom, null);
  const [emoji, setEmoji] = useState<string>(EMOJIS[0]);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    const saved = readProfile();
    if (saved) {
      setName(saved.name);
      setEmoji(saved.emoji);
    }
  }, []);

  useEffect(() => {
    if (!state?.ok) return;
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, emoji }));
    } catch {}
    onJoined();
  }, [state, onJoined, name, emoji]);

  const serverError = state && !state.ok ? state : null;

  return (
    <form
      action={action}
      onSubmit={(event) => {
        const problem = nameProblem(name);
        if (problem) {
          event.preventDefault();
          setNameError(problem);
        } else {
          setNameError(null);
        }
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1 px-1">
        <h2 className="text-title2 font-bold">Create your profile</h2>
        <p className="text-subhead text-muted">Just a first name and a face. No email, no phone number, no password.</p>
      </div>
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="emoji" value={emoji} />
      {serverError && serverError.field !== "firstName" && <Banner tone="danger">{serverError.error}</Banner>}

      <div className="flex justify-center">
        <span className="inline-flex size-24 items-center justify-center rounded-full bg-accent-soft shadow-card">
          <EmojiImage emoji={emoji} className="size-16" />
        </span>
      </div>

      <FieldGroup>
        <Field
          label="Your first name"
          name="firstName"
          autoComplete="given-name"
          enterKeyHint="go"
          placeholder="Ayesha"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameError ?? (serverError?.field === "firstName" ? serverError.error : null)}
        />
      </FieldGroup>

      <fieldset className="flex flex-col gap-2">
        <legend className="px-1 pb-2 text-headline">Pick your face</legend>
        <div className="grid grid-cols-6 gap-2 rounded-card bg-surface p-3 shadow-card">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={emoji === e}
              aria-label={`Emoji ${e}`}
              onClick={() => setEmoji(e)}
              className={cn(
                "flex aspect-square min-h-tap items-center justify-center rounded-full transition-transform duration-press active:scale-90",
                emoji === e ? "bg-accent-soft outline outline-2 outline-accent" : "bg-surface2",
              )}
            >
              <EmojiImage emoji={e} className="size-3/5" />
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

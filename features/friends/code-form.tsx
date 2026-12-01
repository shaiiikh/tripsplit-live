"use client";
// The room code form on /j. It only checks the format; the trip page handles unknown codes.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";

export function CodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const digits = code.replace(/\D/g, "");
        if (!/^\d{4}$/.test(digits)) {
          setError("The room code is 4 digits.");
          return;
        }
        router.push(`/j/${digits}`);
      }}
    >
      <FieldGroup>
        <Field
          label="Room code"
          inputMode="numeric"
          autoComplete="one-time-code"
          enterKeyHint="go"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={error}
          placeholder="4821"
          autoFocus
        />
      </FieldGroup>
      <Button type="submit" capsule className="sm:w-full">
        Continue
      </Button>
    </form>
  );
}

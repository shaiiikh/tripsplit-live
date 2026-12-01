"use client";
// Trip setup: destination, the three costs in PKR, days and months until the trip. A new
// trip starts empty with examples as hints; editing fills in the current values. The
// same form creates a room and edits it; the server validates every field again. Each
// successful result is reported once, even though the sheet keeps the form mounted.
import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Banner } from "@/components/ui/states";
import { createRoom, updateSetup, type ActionResult } from "./host-actions";
import type { PublicState } from "./schemas";

type Props = { roomId?: string; current?: PublicState; onDone: () => void };

export function TripSetupForm({ roomId, current, onDone }: Props) {
  const submit = roomId ? updateSetup.bind(null, roomId) : createRoom;
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(submit, null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const handled = useRef<ActionResult | null>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (state?.ok && handled.current !== state) {
      handled.current = state;
      onDoneRef.current();
    }
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-4">
      {state && !state.ok && !state.fieldErrors && <Banner tone="danger">{state.error}</Banner>}
      <FieldGroup>
        <Field label="Destination" name="destination" defaultValue={current?.destination} placeholder="e.g. Hunza, Skardu, Murree" maxLength={40} required error={errors.destination} />
      </FieldGroup>
      <FieldGroup footer={<p className="px-4 text-footnote text-muted">Totals for the whole group, in whole rupees.</p>}>
        <Field label="Transport (Rs)" name="transportPkr" inputMode="numeric" defaultValue={current ? String(current.transport_pkr) : undefined} placeholder="e.g. 90000" error={errors.transportPkr} />
        <Field label="Hotel (Rs)" name="hotelPkr" inputMode="numeric" defaultValue={current ? String(current.hotel_pkr) : undefined} placeholder="e.g. 120000" error={errors.hotelPkr} />
        <Field label="Food (Rs)" name="foodPkr" inputMode="numeric" defaultValue={current ? String(current.food_pkr) : undefined} placeholder="e.g. 60000" error={errors.foodPkr} />
      </FieldGroup>
      <FieldGroup>
        <Field label="Days" name="days" inputMode="numeric" defaultValue={current ? String(current.days) : undefined} placeholder="1 to 7" error={errors.days} />
        <Field label="Months until the trip" name="months" inputMode="numeric" defaultValue={current ? String(current.months) : undefined} placeholder="0 to 24" error={errors.months} />
      </FieldGroup>
      <Button type="submit" capsule busy={pending} busyLabel="Saving…" className="sm:w-full">
        {roomId ? "Save trip" : "Create trip and get a code"}
      </Button>
    </form>
  );
}

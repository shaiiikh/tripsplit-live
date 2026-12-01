"use client";
// NumberTicker: counts smoothly from the old value to the new one with a spring, so a
// total changing on the projector is easy to follow. React renders the first value only;
// after that the effect writes the text directly, so there is no flash of the final number
// and no re-render per frame. With reduced motion it simply shows the new value.
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { spring } from "@/lib/design/tokens";

const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
export const formatPkr = (n: number) => pkr.format(n);

type NumberTickerProps = {
  value: number;
  format?: (n: number) => string;
  className?: string;
};

export function NumberTicker({ value, format = formatPkr, className }: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [firstValue] = useState(value);
  const shown = useRef(value);
  const formatRef = useRef(format);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    formatRef.current = format;
  }, [format]);

  useEffect(() => {
    const node = ref.current;
    if (!node || shown.current === value) return;
    if (reduceMotion) {
      shown.current = value;
      node.textContent = formatRef.current(value);
      return;
    }
    const controls = animate(shown.current, value, {
      ...spring.number,
      onUpdate: (latest) => {
        shown.current = latest;
        node.textContent = formatRef.current(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [value, reduceMotion]);

  return (
    <span ref={ref} className={className ? `tabular ${className}` : "tabular"}>
      {format(firstValue)}
    </span>
  );
}

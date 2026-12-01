"use client";
// The host's friends: avatar cards in two columns with a status chip. Up to 24 friends get
// cards; beyond that they turn into compact rows so 60 stay readable. Keys are
// stable (name, emoji and occurrence), so hiding one friend never re-animates the others.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Avatar } from "@/components/ui/avatar";
import { formatPkr } from "@/components/ui/number-ticker";
import { EmptyState, StatusChip } from "@/components/ui/states";
import { spring } from "@/lib/design/tokens";
import type { FriendMoney } from "@/lib/money/split";
import { paymentMethodLabel } from "./labels";
import type { PublicState } from "./schemas";

const COMPACT_ABOVE = 24;

function stableKeys(friends: PublicState["friends"]) {
  const seen = new Map<string, number>();
  return friends.map((f) => {
    const base = `${f.first_name}|${f.emoji}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return `${base}|${n}`;
  });
}

export function FriendsGrid({ friends, money }: { friends: PublicState["friends"]; money: FriendMoney[] }) {
  const reduceMotion = useReducedMotion();
  if (friends.length === 0) {
    return <EmptyState title="🏔️ Waiting for friends" body="Share the code or the QR. Names appear here once you approve them." />;
  }
  const compact = friends.length > COMPACT_ABOVE;
  const keys = stableKeys(friends);

  return (
    <ul aria-label="Friends on this trip" className={compact ? "grid grid-cols-1 gap-2" : "grid grid-cols-2 gap-3"}>
      <AnimatePresence initial={false}>
        {friends.map((friend, i) => (
          <motion.li
            key={keys[i]}
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={spring.listInsert}
            className={
              compact
                ? "flex min-w-0 items-center gap-3 rounded-card bg-surface px-4 py-2 shadow-card"
                : "flex min-w-0 flex-col items-center gap-2 rounded-card bg-surface p-4 text-center shadow-card"
            }
          >
            <Avatar name={friend.first_name} emoji={friend.emoji} size={compact ? "md" : "lg"} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-headline" title={friend.first_name}>
                {friend.first_name}
              </p>
              <p className="truncate text-footnote text-muted">
                <span className="money">Rs {formatPkr(friend.paid_pkr)}</span>
                {friend.last_method ? ` · ${paymentMethodLabel[friend.last_method]}` : ""}
              </p>
            </div>
            {money[i] && <StatusChip status={money[i].status} className="text-footnote" />}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

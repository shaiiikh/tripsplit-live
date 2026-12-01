"use client";
// The projector's friends: large avatar cards with a status chip. Up to 24 friends get big
// cards; beyond that the cards turn compact so all 60 fit on a 1920x1080 screen. Keys are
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
    return <EmptyState title="🏔️ Waiting for friends" body="Scan the QR code to join. Names appear here once approved." />;
  }
  const compact = friends.length > COMPACT_ABOVE;
  const keys = stableKeys(friends);

  return (
    <ul
      aria-label="Friends on this trip"
      className={compact ? "grid grid-cols-4 gap-2 2xl:grid-cols-6" : "grid grid-cols-3 gap-3 2xl:grid-cols-4"}
    >
      <AnimatePresence initial={false}>
        {friends.map((friend, i) => (
          <motion.li
            key={keys[i]}
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={spring.listInsert}
            className={
              compact
                ? "flex min-w-0 items-center gap-2 rounded-card bg-surface px-3 py-2"
                : "flex min-w-0 flex-col items-center gap-2 rounded-card bg-surface p-4 text-center"
            }
          >
            <Avatar name={friend.first_name} emoji={friend.emoji} size={compact ? "md" : "lg"} />
            <div className="min-w-0 flex-1">
              <p className={compact ? "truncate text-headline" : "truncate text-title3 font-semibold"} title={friend.first_name}>
                {friend.first_name}
              </p>
              <p className={compact ? "truncate text-footnote text-muted" : "truncate text-subhead text-muted"}>
                {!compact && <span className="money">Rs {formatPkr(friend.paid_pkr)}</span>}
                {!compact && friend.last_method ? " · " : ""}
                {friend.last_method ? paymentMethodLabel[friend.last_method] : ""}
              </p>
            </div>
            {money[i] && <StatusChip status={money[i].status} />}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

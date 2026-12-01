// The 24 avatar emojis as Microsoft Fluent 3D images (MIT, see public/emoji/LICENSE.txt),
// so every phone and the laptop show the same glossy emoji instead of each system's own.
// Any other emoji falls back to the system font.

const files: Record<string, string> = {
  "🏔️": "snow-capped-mountain",
  "🚙": "sport-utility-vehicle",
  "🎒": "backpack",
  "🍎": "red-apple",
  "☕": "hot-beverage",
  "📸": "camera-with-flash",
  "🎧": "headphone",
  "⚽": "soccer-ball",
  "🏏": "cricket-game",
  "🌸": "cherry-blossom",
  "🐐": "goat",
  "🦅": "eagle",
  "🍉": "watermelon",
  "🍕": "pizza",
  "🌙": "crescent-moon",
  "⭐": "star",
  "🔥": "fire",
  "🌈": "rainbow",
  "🎸": "guitar",
  "📚": "books",
  "🧭": "compass",
  "⛺": "tent",
  "🚲": "bicycle",
  "🛶": "canoe",
};

export function EmojiImage({ emoji, className }: { emoji: string; className?: string }) {
  const file = files[emoji];
  if (!file) return <span className={className}>{emoji}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- 128 px static WebP; next/image would add JS to the phone page for no gain
  return <img src={`/emoji/${file}.webp`} alt="" width={128} height={128} loading="lazy" decoding="async" draggable={false} className={className} />;
}

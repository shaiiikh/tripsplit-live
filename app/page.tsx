// Home page placeholder. The real entry points (/j for friends, /host for the projector)
// arrive in later slices; this page only proves the app builds and deploys.
export default function Home() {
  return (
    <main className="pt-safe pb-safe px-safe flex min-h-dvh items-center justify-center">
      <h1 className="text-3xl font-semibold tracking-tight">TripSplit Live</h1>
    </main>
  );
}

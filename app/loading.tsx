import { LeaderboardSkeleton } from "@/components/LeaderboardSkeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        {["w-36", "w-48", "w-28", "w-44", "w-40", "w-20"].map((w) => (
          <div key={w} className={`h-14 ${w} animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800`} />
        ))}
      </div>
      <LeaderboardSkeleton podium />
    </div>
  );
}

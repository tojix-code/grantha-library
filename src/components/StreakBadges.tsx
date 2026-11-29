import { getStreak, getUserBadges } from "@/lib/gamification";

export default async function StreakBadges({ userId }: { userId: string }) {
  const [streak, badges] = await Promise.all([
    getStreak(userId),
    getUserBadges(userId),
  ]);
  return (
    <div className="card">
      <h3>
        <span className="streak-flame">🔥</span> Your streak:{" "}
        {streak?.currentStreak ?? 0} day{(streak?.currentStreak ?? 0) === 1 ? "" : "s"}
      </h3>
      <p className="small muted">
        Longest streak: {streak?.longestStreak ?? 0} days. Read or take a quiz
        every day to keep it going.
      </p>
      <h3 style={{ marginTop: 14 }}>Badges</h3>
      {badges.length === 0 ? (
        <p className="small muted">
          No badges yet — read your first chapter or finish a quiz to earn one.
        </p>
      ) : (
        <div>
          {badges.map((ub) => (
            <span key={ub.badgeId} className="badge-chip" title={ub.badge.description}>
              {ub.badge.icon} {ub.badge.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

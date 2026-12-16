import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from './useApiResource.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const resource = useApiResource<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
  const status = resource.status === 'success'
    ? resource.data.leaderboard.length ? 'success' : 'empty'
    : resource.status;

  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      status={status}
      emptyMessage="No leaderboard rankings yet."
      errorMessage={resource.status === 'error' ? resource.message : undefined}
    >
      <ol className="list-group list-group-numbered">
        {resource.status === 'success' && resource.data.leaderboard.map((entry) => (
          <li className="list-group-item" key={entry.rank}>
            {entry.teamName} — {entry.totalPoints} points
          </li>
        ))}
      </ol>
    </CapabilityCard>
  );
}

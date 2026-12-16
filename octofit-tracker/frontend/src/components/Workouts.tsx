import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from './useApiResource.js';

type WorkoutSuggestion = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason: string };

export default function Workouts() {
  const email = 'mona@example.com';
  const resource = useApiResource<{ suggestions: WorkoutSuggestion[] }>(
    `/api/workouts/suggestions/${encodeURIComponent(email)}`,
  );
  const status = resource.status === 'success'
    ? resource.data.suggestions.length ? 'success' : 'empty'
    : resource.status;

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      status={status}
      emptyMessage="No workout suggestions yet."
      errorMessage={resource.status === 'error' ? resource.message : undefined}
    >
      <ul className="list-group">
        {resource.status === 'success' && resource.data.suggestions.map((workout, index) => (
          <li className="list-group-item" key={workout._id ?? `${workout.title}-${index}`}>
            <strong>{workout.title}</strong>{workout.focus ? ` — ${workout.focus}` : ''}
            {workout.minutes ? `, ${workout.minutes} minutes` : ''}
            {workout.difficulty ? ` (${workout.difficulty})` : ''}
            <p className="mb-0">{workout.reason}</p>
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}

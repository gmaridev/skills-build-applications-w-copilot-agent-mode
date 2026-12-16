import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from './useApiResource.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };

export default function Activities() {
  const resource = useApiResource<{ activities: Activity[] }>('/api/activities');
  const status = resource.status === 'success'
    ? resource.data.activities.length ? 'success' : 'empty'
    : resource.status;

  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      status={status}
      emptyMessage="No activities yet."
      errorMessage={resource.status === 'error' ? resource.message : undefined}
    >
      <ul className="list-group">
        {resource.status === 'success' && resource.data.activities.map((activity, index) => (
          <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
            {activity.type} — {activity.minutes} minutes, {activity.points} points
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}

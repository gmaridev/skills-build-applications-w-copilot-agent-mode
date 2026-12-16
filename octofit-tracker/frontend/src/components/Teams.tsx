import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from './useApiResource.js';

type Team = { _id?: string; name: string; mascot: string; members?: string[] };

export default function Teams() {
  const resource = useApiResource<{ teams: Team[] }>('/api/teams');
  const status = resource.status === 'success'
    ? resource.data.teams.length ? 'success' : 'empty'
    : resource.status;

  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      status={status}
      emptyMessage="No teams yet."
      errorMessage={resource.status === 'error' ? resource.message : undefined}
    >
      <ul className="list-group">
        {resource.status === 'success' && resource.data.teams.map((team, index) => (
          <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
            <strong>{team.name}</strong> — {team.mascot}; members: {(team.members ?? []).join(', ') || 'none'}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}

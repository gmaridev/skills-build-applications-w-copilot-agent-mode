import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizedFocus(value: string) {
  const focus = value.trim().toLowerCase();
  if (/endurance|cardio|run|walk|cycle|swim/.test(focus)) return 'endurance';
  if (/strength|weight|resistance/.test(focus)) return 'strength';
  return focus;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError('Activity details are required', 400);
  const { userId, teamId, type, minutes } = input;
  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)
    || typeof teamId !== 'string' || !mongoose.isValidObjectId(teamId)) {
    throw httpError('Valid userId and teamId values are required', 400);
  }
  if (typeof type !== 'string' || !type.trim()
    || typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError('A type and positive minutes value are required', 400);
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError('The requested user or team was not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError('Team details are required', 400);
  const { name, mascot } = input;
  const members = input.members === undefined ? [] : input.members;
  if (typeof name !== 'string' || !name.trim()) throw httpError('A team name is required', 400);
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError('A team mascot is required', 400);
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
    throw httpError('Team members must be valid user IDs', 400);
  }

  const users = members.length ? await User.find({ _id: { $in: members } }).select('_id').lean() : [];
  if (users.length !== members.length) throw httpError('One or more team members were not found', 404);

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members });
}

export async function getLeaderboard() {
  const totals = await Team.aggregate<{ teamName: string; totalPoints: number }>([
    {
      $lookup: {
        from: Activity.collection.name,
        localField: '_id',
        foreignField: 'team',
        as: 'activities',
      },
    },
    { $addFields: { totalPoints: { $sum: '$activities.points' } } },
    { $sort: { totalPoints: -1, name: 1 } },
    { $project: { _id: 0, teamName: '$name', totalPoints: 1 } },
  ]);
  return totals.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError('The requested user was not found', 404);

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const goalFocus = normalizedFocus(user.fitnessGoal);
  const recentFocus = recentActivity ? normalizedFocus(recentActivity.type) : undefined;
  const workouts = await Workout.find().sort({ title: 1 }).lean();
  const matchingGoal = workouts.filter((workout) => normalizedFocus(workout.focus) === goalFocus);
  const matchingActivity = recentFocus
    ? workouts.filter((workout) => normalizedFocus(workout.focus) === recentFocus)
    : [];
  const suggestions = matchingGoal.length ? matchingGoal : matchingActivity.length ? matchingActivity : workouts;

  return suggestions.map((workout) => {
    const focus = normalizedFocus(workout.focus);
    const reason = focus === goalFocus
      ? `Recommended to support your ${user.fitnessGoal} goal.`
      : recentActivity && focus === recentFocus
        ? `Recommended based on your recent ${recentActivity.type} activity.`
        : `Suggested to support your ${user.fitnessGoal} goal.`;
    return { ...workout, reason };
  });
}

export { User };

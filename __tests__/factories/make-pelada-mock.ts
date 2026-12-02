import type { Match, Pelada, Player, Team } from "@/store/pelada/types";
import { v4 as uuid } from "uuid";

export function makePeladaMock(props?: Partial<Pelada>): Pelada {
  return {
    id: "pelada-1",
    name: "Pelada teste",
    matchDuration: 10,
    goalLimit: 3,
    maxConsecutiveWins: 2,
    overtimeEnabled: true,
    overtimeDuration: 2,
    playersPerTeam: 5,
    sessionStarted: false,
    createdAt: 1_700_000_000_000,
    players: [],
    sessionPlayers: [],
    matches: [],
    queue: [],
    ...props,
  };
}
export function makeTeamMock(props?: Partial<Team>): Team {
  return {
    id: "team-a",
    name: "Time A",
    consecutiveWins: 2,
    players: [],
    score: 2,
    ...props,
  };
}

export function makeMatchMock(props?: Partial<Match>): Match {
  return {
    id: uuid(),
    teamA: makeTeamMock({ id: "team-a", name: "Time A" }),
    teamB: makeTeamMock({ id: "team-b", name: "Time B", consecutiveWins: 0 }),
    startTime: 1_700_000_000_000,
    duration: 600,
    goalLimit: 3,
    isActive: true,
    goals: [],
    ...props,
  };
}

export function makePlayerMock(props?: Partial<Player>): Player[] {
  return [
    { id: "1", name: "João", goals: 0, ...props },
    { id: "2", name: "Marcos", goals: 0, ...props },
    { id: "3", name: "Rafael", goals: 0, ...props },
    { id: "4", name: "Pedro", goals: 0, ...props },
    { id: "5", name: "Lucas", goals: 0, ...props },
    { id: "6", name: "Gabriel", goals: 0, ...props },
    { id: "7", name: "Matheus", goals: 0, ...props },
    { id: "8", name: "Felipe", goals: 0, ...props },
    { id: "9", name: "Bruno", goals: 0, ...props },
    { id: "10", name: "André", goals: 0, ...props },
  ];
}

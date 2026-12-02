import { v4 as uuid } from "uuid";
import type { StateCreator } from "zustand";
import type { PeladaState } from "../pelada-state";
import type { PlayerStatus, Substitution, Team } from "../types";

export interface TeamsSlice {
  drawTeams(): void;
  startNextMatch(queueOverride?: Team[]): void;
  setQueue(queue: Team[]): void;
  manualSubstitution(
    targetTeamId: string,
    sourceTeamId: string,
    playerId: string,
  ): void;
}
export const createTeamsSlice: StateCreator<PeladaState, [], [], TeamsSlice> = (
  set,
  get,
) => ({
  drawTeams: () => {
    const pelada = get().pelada;

    if (!pelada || pelada.sessionStarted) {
      return;
    }

    const shuffled = [...pelada.players].sort(() => Math.random() - 0.5);

    const teams: Team[] = [];

    const playersPerTeam = pelada.playersPerTeam;
    const totalTeams = Math.ceil(shuffled.length / playersPerTeam);

    for (let i = 0; i < totalTeams; i++) {
      const start = i * playersPerTeam;
      const teamPlayers = shuffled.slice(start, start + playersPerTeam);

      if (teamPlayers.length > 0) {
        const teamLetter = String.fromCharCode(65 + i);

        teams.push({
          id: uuid(),
          name: `Time ${teamLetter}`,
          players: teamPlayers.map((player) => ({
            ...player,
          })),
          score: 0,
          consecutiveWins: 0,
        });
      }
    }

    set({
      pelada: {
        ...pelada,
        queue: teams,
      },
    });
  },
  startNextMatch: (queueOverride) => {
    set((state) => {
      const pelada = state.pelada;

      if (!pelada || !pelada.currentMatch) {
        return state;
      }

      const lastMatch = pelada.currentMatch;

      let updatedQueue = [...pelada.queue];

      let autoRested = false;

      let restingTeamId: string | undefined;

      updatedQueue = updatedQueue.map((team) => ({
        ...team,
        justReturned: false,
      }));

      if (!lastMatch.winnerId) {
        const teamA = updatedQueue[0];

        const teamB = updatedQueue[1];

        updatedQueue.splice(0, 2);

        const restingTeamIndex = updatedQueue.findIndex(
          (t) => t.isResting && t.matchesToRest === 1,
        );

        if (restingTeamIndex !== -1) {
          const restingTeam = {
            ...updatedQueue[restingTeamIndex],
          };

          updatedQueue.splice(restingTeamIndex, 1);

          const nextMatch = [
            {
              ...restingTeam,
              isResting: false,
              matchesToRest: 0,
              consecutiveWins: 0,
              justReturned: true,
            },
            updatedQueue.length > 0
              ? {
                  ...updatedQueue[0],
                }
              : null,
          ].filter((team): team is Team => Boolean(team));

          if (nextMatch.length === 2) {
            updatedQueue.shift();
          }

          if (teamA) {
            updatedQueue.push({
              ...teamA,
              consecutiveWins: 0,
              isResting: false,
              matchesToRest: 0,
            });
          }

          if (teamB) {
            updatedQueue.push({
              ...teamB,
              consecutiveWins: 0,
              isResting: false,
              matchesToRest: 0,
            });
          }

          updatedQueue = [...nextMatch, ...updatedQueue];
        } else {
          if (teamA) {
            updatedQueue.push({
              ...teamA,
              consecutiveWins: 0,
              isResting: false,
              matchesToRest: 0,
            });
          }

          if (teamB) {
            updatedQueue.push({
              ...teamB,
              consecutiveWins: 0,
              isResting: false,
              matchesToRest: 0,
            });
          }
        }
      } else {
        const winnerIndex = updatedQueue.findIndex(
          (t) => t.id === lastMatch.winnerId,
        );

        const loserIndex = winnerIndex === 0 ? 1 : 0;

        if (winnerIndex !== -1) {
          const winner = {
            ...updatedQueue[winnerIndex],
          };

          const loser = {
            ...updatedQueue[loserIndex],
          };

          winner.consecutiveWins += 1;

          if (winner.consecutiveWins >= pelada.maxConsecutiveWins) {
            autoRested = true;

            restingTeamId = winner.id;

            updatedQueue.splice(0, 2);

            updatedQueue.push({
              ...loser,
              consecutiveWins: 0,
              isResting: false,
              matchesToRest: 0,
            });

            updatedQueue.push({
              ...winner,
              consecutiveWins: 0,
              isResting: true,
              matchesToRest: 1,
              justReturned: false,
            });
          } else {
            updatedQueue.splice(loserIndex, 1);

            updatedQueue.push({
              ...loser,
              consecutiveWins: 0,
              isResting: false,
              matchesToRest: 0,
            });

            updatedQueue = updatedQueue.map((team) => {
              if (
                team.isResting &&
                team.matchesToRest !== undefined &&
                team.matchesToRest > 0
              ) {
                const newMatchesToRest = team.matchesToRest - 1;

                return {
                  ...team,
                  matchesToRest: newMatchesToRest,
                };
              }

              return team;
            });

            const restingTeamIndex = updatedQueue.findIndex(
              (t) => t.isResting && t.matchesToRest === 0,
            );

            if (restingTeamIndex !== -1) {
              const restingTeam = {
                ...updatedQueue[restingTeamIndex],
              };

              updatedQueue.splice(restingTeamIndex, 1);

              updatedQueue.splice(1, 0, {
                ...restingTeam,
                isResting: false,
                matchesToRest: 0,
                justReturned: true,
              });
            }

            updatedQueue[0] = winner;
          }
        }
      }

      const updatedLastMatch = {
        ...lastMatch,
        autoRested,
        restingTeamId,
      };

      const updatedMatches = [...pelada.matches];

      const lastMatchIndex = updatedMatches.findIndex(
        (m) => m.id === lastMatch.id,
      );

      if (lastMatchIndex !== -1) {
        updatedMatches[lastMatchIndex] = updatedLastMatch;
      } else {
        updatedMatches.push(updatedLastMatch);
      }

      const finalQueue: Team[] = (queueOverride ?? updatedQueue).map((team) => {
        return {
          ...team,
        };
      });

      return {
        ...state,
        pelada: {
          ...pelada,
          queue: finalQueue,
          currentMatch: undefined,
          matches: updatedMatches,
          queueManuallyOrganized: false,
        },
      };
    });
  },
  setQueue: (queue) => {
    set((state) => {
      const pelada = state.pelada;

      if (!pelada) return state;

      return {
        pelada: {
          ...pelada,
          queue: queue.map((team, index) => {
            const status: PlayerStatus =
              index < 2 ? "playing" : team.isResting ? "resting" : "waiting";

            return {
              ...team,
              players: team.players.map((player) => ({
                ...player,
                status,
              })),
            };
          }),
          queueManuallyOrganized: true,
        },
      };
    });
  },
  manualSubstitution: (
    targetTeamId: string,
    sourceTeamId: string,
    playerId: string,
  ) => {
    set((state) => {
      const pelada = state.pelada;

      if (!pelada) {
        return state;
      }

      const targetTeamIndex = pelada.queue.findIndex(
        (team) => team.id === targetTeamId,
      );

      const sourceTeamIndex = pelada.queue.findIndex(
        (team) => team.id === sourceTeamId,
      );

      if (targetTeamIndex === -1 || sourceTeamIndex === -1) {
        return state;
      }

      const updatedQueue = [...pelada.queue];

      const targetTeam = {
        ...updatedQueue[targetTeamIndex],
      };

      const sourceTeam = {
        ...updatedQueue[sourceTeamIndex],
      };

      const playerIndex = sourceTeam.players.findIndex(
        (player) => player.id === playerId,
      );

      if (playerIndex === -1) {
        return state;
      }

      const player = {
        ...sourceTeam.players[playerIndex],
      };

      const substitution: Substitution = {
        outPlayerId: "",
        outPlayerName: "",
        inPlayerId: player.id,
        inPlayerName: player.name,
        fromTeamId: sourceTeam.id,
        fromTeamName: sourceTeam.name,
        toTeamId: targetTeam.id,
        toTeamName: targetTeam.name,
        timestamp: Date.now(),
        reason: "other",
      };

      sourceTeam.players = sourceTeam.players.filter(
        (player) => player.id !== playerId,
      );

      targetTeam.players.push(player);

      updatedQueue[targetTeamIndex] = targetTeam;
      updatedQueue[sourceTeamIndex] = sourceTeam;

      let updatedMatch = pelada.currentMatch;

      if (updatedMatch) {
        updatedMatch = {
          ...updatedMatch,
          substitutions: [...(updatedMatch.substitutions ?? []), substitution],
        };

        if (updatedMatch.teamA.id === targetTeamId) {
          updatedMatch = {
            ...updatedMatch,
            teamA: targetTeam,
          };
        } else if (updatedMatch.teamB.id === targetTeamId) {
          updatedMatch = {
            ...updatedMatch,
            teamB: targetTeam,
          };
        }
      }

      return {
        pelada: {
          ...pelada,
          queue: updatedQueue,
          currentMatch: updatedMatch,
          recentSubstitutions: [
            substitution,
            ...(pelada.recentSubstitutions ?? []),
          ].slice(0, 5),
        },
      };
    });
  },
});

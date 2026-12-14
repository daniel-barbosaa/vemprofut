import { usePeladaStore } from "@/store/pelada/pelada.store";
import { renderHook } from "@testing-library/react";
import {
  makeMatchMock,
  makePeladaMock,
} from "@tests/factories/make-pelada-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useHistory } from "./use-history";

vi.mock("@/store/pelada/pelada.store", () => ({
  usePeladaStore: vi.fn(),
}));

describe("useHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should calculate matches, goals, wins and longest winning streak per team", () => {
    const matches = [
      makeMatchMock({
        teamA: {
          id: "a",
          name: "Time a",
          score: 3,
          consecutiveWins: 0,
          players: [],
        },
        teamB: {
          id: "b",
          name: "Verde",
          score: 1,
          consecutiveWins: 0,
          players: [],
        },
        winnerId: "a",
        teamAConsecutiveWins: 0,
      }),
      makeMatchMock({
        teamA: {
          id: "a",
          name: "Time a",
          score: 2,
          consecutiveWins: 0,
          players: [],
        },
        teamB: {
          id: "b",
          name: "Time b",
          score: 2,
          consecutiveWins: 0,
          players: [],
        },
        winnerId: "a",
        teamAConsecutiveWins: 2,
      }),
      makeMatchMock({
        teamA: {
          id: "b",
          name: "Time c",
          score: 0,
          consecutiveWins: 0,
          players: [],
        },
        teamB: {
          id: "c",
          name: "Time d",
          score: 1,
          consecutiveWins: 0,
          players: [],
        },
        winnerId: "c",
        teamBConsecutiveWins: 1,
      }),
    ];
    const pelada = makePeladaMock({ matches });
    vi.mocked(usePeladaStore).mockReturnValue({ pelada } as ReturnType<
      typeof usePeladaStore
    >);

    const { result } = renderHook(() => useHistory());

    expect(result.current.stats).toEqual({
      a: { wins: 2, goals: 5, matches: 2, maxStreak: 3 },
      b: { wins: 0, goals: 3, matches: 3, maxStreak: 0 },
      c: { wins: 1, goals: 1, matches: 1, maxStreak: 2 },
    });
    expect(result.current.pelada).toBe(pelada);
  });

  it("should count matches and goals for draws without assigning victory", () => {
    const pelada = makePeladaMock({
      matches: [
        makeMatchMock({
          teamA: {
            id: "a",
            name: "Time A",
            score: 0,
            consecutiveWins: 0,
            players: [],
          },
          teamB: {
            id: "b",
            name: "Time B",
            score: 0,
            consecutiveWins: 0,
            players: [],
          },
        }),
      ],
    });
    vi.mocked(usePeladaStore).mockReturnValue({ pelada } as ReturnType<
      typeof usePeladaStore
    >);

    const { result } = renderHook(() => useHistory());

    expect(result.current.stats.a).toEqual({
      wins: 0,
      goals: 0,
      matches: 1,
      maxStreak: 0,
    });
    expect(result.current.stats.b).toEqual({
      wins: 0,
      goals: 0,
      matches: 1,
      maxStreak: 0,
    });
  });

  it("should format zero, missing and positive durations as minutes and seconds", () => {
    vi.mocked(usePeladaStore).mockReturnValue({
      pelada: makePeladaMock(),
    } as ReturnType<typeof usePeladaStore>);
    const { result } = renderHook(() => useHistory());

    expect(result.current.formatDuration()).toBe("0:00");
    expect(result.current.formatDuration(0)).toBe("0:00");
    expect(result.current.formatDuration(9)).toBe("0:09");
    expect(result.current.formatDuration(60)).toBe("1:00");
    expect(result.current.formatDuration(125)).toBe("2:05");
  });

  it.each([
    ["goal_limit", "Limite de gols"],
    ["time", "Tempo esgotado"],
    ["manual", "Encerrada manualmente"],
    [undefined, "Finalizada"],
    ["unknown", "Finalizada"],
  ])("should describe end reason %s", (reason, expected) => {
    vi.mocked(usePeladaStore).mockReturnValue({
      pelada: makePeladaMock(),
    } as ReturnType<typeof usePeladaStore>);
    const { result } = renderHook(() => useHistory());

    expect(result.current.getEndReasonText(reason as never)).toBe(expected);
  });

  it("should fail clearly when there is no pelada in the store", () => {
    vi.mocked(usePeladaStore).mockReturnValue({ pelada: null } as ReturnType<
      typeof usePeladaStore
    >);

    expect(() => renderHook(() => useHistory())).toThrow(
      "History requires pelada",
    );
  });
});

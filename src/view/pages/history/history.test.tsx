import { usePeladaStore } from "@/store/pelada/pelada.store";
import { render, screen } from "@testing-library/react";
import {
  makeMatchMock,
  makePeladaMock,
} from "@tests/factories/make-pelada-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { History } from "./index";

vi.mock("@/store/pelada/pelada.store", () => ({
  usePeladaStore: vi.fn(),
}));

describe("History", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should show the empty state when no matches have been played", () => {
    vi.mocked(usePeladaStore).mockReturnValue({
      pelada: makePeladaMock(),
    } as ReturnType<typeof usePeladaStore>);

    render(<History />);

    expect(screen.getByRole("heading", { name: "Histórico" })).toBeDefined();
    expect(screen.getByText("0 partidas realizadas")).toBeDefined();
    expect(screen.getByText("Nenhuma partida registrada")).toBeDefined();
  });

  it("should show match count, totals, team statistics and match details", () => {
    const firstMatch = makeMatchMock({
      id: "match-1",
      startTime: new Date(2025, 0, 1, 10).getTime(),
      actualDuration: 125,
      endReason: "goal_limit",
      winnerId: "team-a",
      teamA: {
        id: "team-a",
        name: "Time A",
        score: 3,
        consecutiveWins: 0,
        players: [],
      },
      teamB: {
        id: "team-b",
        name: "Time B",
        score: 1,
        consecutiveWins: 0,
        players: [],
      },
      teamAConsecutiveWins: 1,
    });
    const secondMatch = makeMatchMock({
      id: "match-2",
      startTime: new Date(2025, 0, 1, 11).getTime(),
      actualDuration: 60,
      endReason: "time",
      teamA: {
        id: "team-a",
        name: "Time A",
        score: 2,
        consecutiveWins: 0,
        players: [],
      },
      teamB: {
        id: "team-b",
        name: "Time B",
        score: 2,
        consecutiveWins: 0,
        players: [],
      },
    });
    const pelada = makePeladaMock({
      matches: [firstMatch, secondMatch],
      queue: [
        {
          id: "team-a",
          name: "Time A",
          score: 0,
          consecutiveWins: 0,
          players: [],
        },
        {
          id: "team-b",
          name: "Time B",
          score: 0,
          consecutiveWins: 0,
          players: [],
        },
      ],
    });
    vi.mocked(usePeladaStore).mockReturnValue({ pelada } as ReturnType<
      typeof usePeladaStore
    >);

    render(<History />);

    expect(screen.getByText("2 partidas realizadas")).toBeDefined();
    expect(
      screen.getByText("Total de Partidas").parentElement?.textContent,
    ).toContain("2");
    expect(
      screen.getByText("Gols Marcados").parentElement?.textContent,
    ).toContain("8");
    expect(screen.getByText("Estatísticas por Time")).toBeDefined();
    expect(screen.getAllByText("Time A").length).toBeGreaterThan(0);
    expect(screen.getByText("Partidas Realizadas")).toBeDefined();
    expect(screen.getByText("Limite de gols")).toBeDefined();
    expect(screen.getByText("Tempo esgotado")).toBeDefined();
    expect(screen.getByText("Empate")).toBeDefined();
    expect(screen.getByText("2:05")).toBeDefined();
  });

  it("should show one match with singular count wording", () => {
    vi.mocked(usePeladaStore).mockReturnValue({
      pelada: makePeladaMock({ matches: [makeMatchMock()] }),
    } as ReturnType<typeof usePeladaStore>);

    render(<History />);

    expect(screen.getByText("1 partida realizada")).toBeDefined();
  });

  it("should show match streak, rest, return and substitution details", () => {
    const pelada = makePeladaMock({
      matches: [
        makeMatchMock({
          winnerId: "team-a",
          autoRested: true,
          teamAConsecutiveWins: 2,
          teamA: {
            id: "team-a",
            name: "Time A",
            score: 3,
            consecutiveWins: 0,
            players: [],
            justReturned: true,
          },
          substitutions: [
            {
              outPlayerId: "p-out",
              outPlayerName: "Jogador que saiu",
              inPlayerId: "p-in",
              inPlayerName: "Jogador que entrou",
              fromTeamId: "team-a",
              fromTeamName: "Time A",
              toTeamId: "team-b",
              toTeamName: "Time B",
              timestamp: 1_700_000_000_000,
            },
          ],
        }),
      ],
    });
    vi.mocked(usePeladaStore).mockReturnValue({ pelada } as ReturnType<
      typeof usePeladaStore
    >);

    render(<History />);

    expect(screen.getByText("Time A: 3ª vitória seguida")).toBeDefined();
    expect(screen.getByText("Time A entrou em descanso")).toBeDefined();
    expect(screen.getByText("Time A voltou após descanso")).toBeDefined();
    expect(screen.getByText("Substituições")).toBeDefined();
    expect(screen.getByText("Jogador que saiu")).toBeDefined();
    expect(screen.getByText("Jogador que entrou")).toBeDefined();
  });
});

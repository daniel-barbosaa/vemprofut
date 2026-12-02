import {
  makeMatchMock,
  makePeladaMock,
  makePlayerMock,
  makeTeamMock,
} from "@tests/factories/make-pelada-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { usePeladaStore } from "../pelada.store";

const mockPelada = makePeladaMock();
const mockPlayer = makePlayerMock();
const mockTeam = makeTeamMock();
const mockMatch = makeMatchMock();
const getSut = () => usePeladaStore.getState();

describe("createTeamsSlice", () => {
  beforeEach(() => {
    getSut().setPelada({
      ...mockPelada,
      players: [...mockPlayer],
    });
  });
  it("should draw team correctly", () => {
    getSut().drawTeams();
    const pelada = getSut().pelada;

    const allPlayers = pelada?.queue.flatMap((team) => team.players);

    expect(pelada?.queue).length(2);
    expect(allPlayers).toHaveLength(mockPlayer.length);
    expect(allPlayers).toEqual(expect.arrayContaining(mockPlayer));
  });
  it("should draw team with five players", () => {
    getSut().drawTeams();
    const pelada = getSut().pelada;
    getSut().drawTeams();

    expect(pelada?.queue[0].players).toHaveLength(5);
  });
  it("should organize start next match correctly", () => {
    const Match = mockMatch;
    const pelada = getSut().pelada;
    getSut().setPelada({
      ...pelada!,
      queue: [
        ...pelada!.queue,
        { ...mockTeam, id: "team-a", name: "Time A", consecutiveWins: 0 },
        { ...mockTeam, id: "tema-b", name: "Time B", consecutiveWins: 0 },
        { ...mockTeam, id: "team-c", name: "Time C", consecutiveWins: 0 },
        { ...mockTeam, id: "team-d", name: "Time D", consecutiveWins: 0 },
      ],
      currentMatch: Match,
    });
    getSut().startNextMatch();
    const updatedPelada = getSut().pelada;

    expect(updatedPelada?.currentMatch).toBeUndefined();
    expect(updatedPelada?.matches).toContainEqual(
      expect.objectContaining(Match),
    );
    expect([updatedPelada?.queue[0], updatedPelada?.queue[1]]).toEqual([
      expect.objectContaining({ name: "Time C" }),
      expect.objectContaining({ name: "Time D" }),
    ]);
  });
});

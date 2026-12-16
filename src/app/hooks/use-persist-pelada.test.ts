import { usePeladaStore } from "@/store/pelada/pelada.store";
import { act, renderHook } from "@testing-library/react";
import { makePeladaMock } from "@tests/factories/make-pelada-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePersistPelada } from "./use-persist-pelada";

const invalidateQueries = vi.fn();

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(),
  useQueryClient: () => ({
    invalidateQueries,
  }),
}));

const mutateAsync = vi.fn();

vi.mock("./use-update-pelada", () => ({
  useUpdatePelada: () => ({
    mutateAsync,
  }),
}));

describe("usePersistPelada", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("should persit pelada correctly", async () => {
    const pelada = makePeladaMock();

    usePeladaStore.setState({ pelada });

    const { result } = renderHook(() => usePersistPelada());

    await act(async () => result.current.persistPelada());

    expect(mutateAsync).toHaveBeenCalledWith({
      pelada,
    });
  });
  it("should not persist when pelada does not exist", async () => {
    usePeladaStore.setState({ pelada: null });

    const { result } = renderHook(() => usePersistPelada());

    await act(async () => {
      await result.current.persistPelada();
    });

    expect(mutateAsync).not.toHaveBeenCalled();
  });
});

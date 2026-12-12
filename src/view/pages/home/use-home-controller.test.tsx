import { useAuth } from "@/app/hooks/use-auth";
import { useUpdatePelada } from "@/app/hooks/use-update-pelada";
import { summarieService } from "@/app/services/summaries";
import { usePeladaStore } from "@/store/pelada/pelada.store";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import {
  makeMatchMock,
  makePeladaMock,
} from "@tests/factories/make-pelada-mock";
import toast from "react-hot-toast";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useHomeController } from "./use-home-controller";

vi.mock("@/app/hooks/use-auth", () => ({ useAuth: vi.fn() }));
vi.mock("@/app/hooks/use-update-pelada", () => ({
  useUpdatePelada: vi.fn(),
}));
vi.mock("@/app/services/summaries", () => ({
  summarieService: { create: vi.fn() },
}));
vi.mock("@/store/pelada/pelada.store", () => ({
  usePeladaStore: vi.fn(),
}));
vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));
const mockMatch = makeMatchMock();

function setup() {
  const queryClient = new QueryClient();

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => useHomeController(), { wrapper });
}

describe("useHomeController", () => {
  const pelada = makePeladaMock({
    matches: [mockMatch, mockMatch],
  });
  const clearPelada = vi.fn();
  const updatePelada = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useAuth).mockReturnValue({
      user: { id: "user-1" } as ReturnType<typeof useAuth>["user"],
      loading: false,
    });
    vi.mocked(usePeladaStore).mockReturnValue({
      pelada,
      clearPelada,
    } as ReturnType<typeof usePeladaStore>);

    vi.mocked(useUpdatePelada).mockReturnValue({
      mutateAsync: updatePelada,
    } as unknown as ReturnType<typeof useUpdatePelada>);

    vi.mocked(summarieService.create).mockResolvedValue({
      error: null,
    } as Awaited<ReturnType<typeof summarieService.create>>);
    updatePelada.mockResolvedValue(undefined);
  });

  it("should saves the summary and finishes the pelada", async () => {
    const { result } = setup();

    await act(async () => {
      await result.current.finishPelada();
    });

    expect(summarieService.create).toHaveBeenCalledWith("user-1", pelada);
    expect(clearPelada).toHaveBeenCalledOnce();
    expect(updatePelada).toHaveBeenCalledWith({
      pelada,
      options: { status: "finished" },
    });
  });

  it("should error in finalize pelada", async () => {
    const error = new Error("Erro ao salvar resumo");
    vi.mocked(summarieService.create).mockResolvedValueOnce({
      error,
    } as Awaited<ReturnType<typeof summarieService.create>>);

    const { result } = setup();

    await act(async () => {
      await result.current.finishPelada();
    });

    expect(toast.error).toHaveBeenNthCalledWith(
      1,
      "Não foi possível salvar a pelada, tente novamente!",
    );
    expect(updatePelada).not.toHaveBeenCalled();
    expect(clearPelada).not.toHaveBeenCalled();
  });
  it("should handle unexpected errors when finishing pelada", async () => {
    vi.mocked(summarieService.create).mockRejectedValueOnce(
      new Error("Erro inesperado"),
    );

    const { result } = setup();

    await act(async () => {
      await result.current.finishPelada();
    });

    expect(toast.error).toHaveBeenCalledWith(
      "Não foi possível finalizar a pelada, tente novamente!",
    );
  });

  it("should not finish pelada when user is not available", async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      loading: false,
    } as ReturnType<typeof useAuth>);

    const { result } = setup();

    await act(async () => {
      await result.current.finishPelada();
    });

    expect(summarieService.create).not.toHaveBeenCalled();
    expect(updatePelada).not.toHaveBeenCalled();
    expect(clearPelada).not.toHaveBeenCalled();
  });

  it("should not finish when pelada is unavailable", async () => {
    vi.mocked(usePeladaStore).mockReturnValue({
      pelada: null,
      clearPelada,
    } as ReturnType<typeof usePeladaStore>);

    const { result } = setup();

    await act(async () => {
      await result.current.finishPelada();
    });

    expect(summarieService.create).not.toHaveBeenCalled();
    expect(updatePelada).not.toHaveBeenCalled();
    expect(clearPelada).not.toHaveBeenCalled();
  });
});

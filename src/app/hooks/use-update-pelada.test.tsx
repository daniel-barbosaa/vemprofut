import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { makePeladaMock } from "@tests/factories/make-pelada-mock";

import { beforeEach, describe, expect, it, vi } from "vitest";
import { QUERY_CACHE_KEYS } from "../constant/query-cache-keys";
import { peladaServices } from "../services/pelada";
import { useAuth } from "./use-auth";
import { useUpdatePelada } from "./use-update-pelada";

vi.mock("@/app/hooks/use-auth", () => ({ useAuth: vi.fn() }));

vi.mock("../services/pelada", () => ({
  peladaServices: {
    update: vi.fn(),
  },
}));

describe("useUpdatePelada", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();

    queryClient = new QueryClient({
      defaultOptions: {
        mutations: { retry: false },
      },
    });

    vi.mocked(useAuth).mockReturnValue({
      user: { id: "user-123" },
    } as ReturnType<typeof useAuth>);
  });

  function setup() {
    return renderHook(() => useUpdatePelada(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    });
  }
  it("should throw when user is not authenticated", async () => {
    vi.mocked(useAuth).mockReturnValueOnce({
      user: null,
    } as ReturnType<typeof useAuth>);

    const { result } = setup();

    await expect(
      result.current.mutateAsync({
        pelada: makePeladaMock(),
      }),
    ).rejects.toThrow("Usuário não autenticado");
    expect(peladaServices.update).not.toHaveBeenCalled();
  });
  it("should update pelada when user its authenticated", async () => {
    const pelada = makePeladaMock();
    vi.mocked(peladaServices.update).mockResolvedValueOnce({
      data: pelada,
    });
    const { result } = setup();

    await act(async () => result.current.mutateAsync({ pelada }));

    expect(peladaServices.update).toHaveBeenCalledWith(
      "user-123",
      pelada,
      undefined,
    );
  });
  it("should invalidate pelada cache after successful update", async () => {
    const pelada = makePeladaMock();

    vi.mocked(peladaServices.update).mockResolvedValueOnce({
      data: pelada,
    });

    const spyInvalidate = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = setup();

    await act(async () => result.current.mutateAsync({ pelada }));

    expect(spyInvalidate).toHaveBeenCalledWith({
      queryKey: [QUERY_CACHE_KEYS.pelada],
    });
  });
});

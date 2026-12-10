import { makePeladaMock } from "@tests/factories/make-pelada-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { summarieService } from ".";

const { query, from } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    range: vi.fn(),
    order: vi.fn(),
    overrideTypes: vi.fn(),
    insert: vi.fn(),
  };

  Object.values(query).forEach((method) => method.mockReturnValue(query));

  return {
    query,
    from: vi.fn(() => query),
  };
});

vi.mock("@/app/lib/supabase", () => ({
  supabase: { from },
}));

describe("summaries service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.values(query).forEach((method) => method.mockReturnValue(query));
  });

  describe("getAll", () => {
    it("should getAll summaries correctly", async () => {
      const summary1 = {
        id: "summary-1",
        user_id: "user-1",
        pelada: makePeladaMock(),
        created_at: "2026-12-08T10:00:00.000Z",
      };

      const summary2 = {
        id: "summary-2",
        user_id: "user-1",
        pelada: makePeladaMock(),
        created_at: "2026-12-09T10:00:00.000Z",
      };

      query.overrideTypes.mockResolvedValueOnce({
        data: [summary1, summary2],
        error: null,
      });

      const result = await summarieService.getAll(5);

      expect(result).toEqual([summary1, summary2]);
      expect(from).toHaveBeenCalledWith("summaries");
      expect(query.select).toHaveBeenCalledWith("*");
      expect(query.order).toHaveBeenCalledWith("created_at", {
        ascending: false,
      });
    });

    it("should getAll summaries in descending order", async () => {
      const summary1 = {
        id: "summary-1",
        user_id: "user-1",
        pelada: makePeladaMock(),
        created_at: "2026-12-08T10:00:00.000Z",
      };

      const summary2 = {
        id: "summary-2",
        user_id: "user-1",
        pelada: makePeladaMock(),
        created_at: "2026-12-09T10:00:00.000Z",
      };

      query.overrideTypes.mockResolvedValueOnce({
        data: [summary2, summary1],
        error: null,
      });

      const result = await summarieService.getAll(2);

      expect(query.order).toHaveBeenCalledWith("created_at", {
        ascending: false,
      });

      expect(result[0]).toEqual(summary2);
      expect(result[1]).toEqual(summary1);
    });
    it("should request the correct range for the first page", async () => {
      const summary1 = {
        id: "summary-1",
        user_id: "user-1",
        pelada: makePeladaMock(),
        created_at: "2026-12-08T10:00:00.000Z",
      };

      const summary2 = {
        id: "summary-2",
        user_id: "user-1",
        pelada: makePeladaMock(),
        created_at: "2026-12-09T10:00:00.000Z",
      };

      query.overrideTypes.mockResolvedValueOnce({
        data: [summary1, summary2],
        error: null,
      });

      await summarieService.getAll(1);

      expect(query.range).toHaveBeenCalledWith(0, 9);
    });

    it("should return [] when data its null", async () => {
      query.overrideTypes.mockResolvedValueOnce({
        data: null,
        error: null,
      });

      const result = await summarieService.getAll(1);

      expect(result).toStrictEqual([]);
    });

    it("should return error in get summaries", async () => {
      const error = new Error("Database error");
      query.overrideTypes.mockResolvedValueOnce({
        data: [],
        error,
      });

      await expect(summarieService.getAll(2)).rejects.toBe(error);
    });
  });

  describe("create", () => {
    it("should create summary correctly", async () => {
      const pelada = makePeladaMock();

      query.insert.mockResolvedValueOnce({
        data: pelada,
        error: null,
      });

      const result = await summarieService.create("user-1", pelada);

      expect(from).toHaveBeenCalledWith("summaries");
      expect(result.error).toBeNull();
      expect(query.insert).toHaveBeenCalledWith({
        user_id: "user-1",
        pelada,
      });
    });
    it("should return error in create summary", async () => {
      const pelada = makePeladaMock();
      const error = new Error("Database error");

      query.insert.mockResolvedValueOnce({
        data: [],
        error,
      });

      const result = await summarieService.create("user-1", pelada);

      expect(result.error).toBe(error);
    });
  });
});

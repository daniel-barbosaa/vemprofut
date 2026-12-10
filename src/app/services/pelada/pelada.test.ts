import { makePeladaMock } from "@tests/factories/make-pelada-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { create } from "./create";
import { findActiveByOwnerId } from "./find-active-by-owner-id";
import { update } from "./update";

const { query, from } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
    maybeSingle: vi.fn(),
    insert: vi.fn(),
    single: vi.fn(),
    update: vi.fn(),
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

describe("pelada services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.values(query).forEach((method) => method.mockReturnValue(query));
  });

  describe("findActiveByOwnerId", () => {
    it("should return the owner's most recent active pelada", async () => {
      const pelada = makePeladaMock();

      query.maybeSingle.mockResolvedValueOnce({
        data: { data: pelada },
        error: null,
      });

      const result = await findActiveByOwnerId("user-1");

      expect(from).toHaveBeenCalledWith("peladas");
      expect(query.select).toHaveBeenCalledWith("data");
      expect(query.eq).toHaveBeenNthCalledWith(1, "owner_id", "user-1");
      expect(query.eq).toHaveBeenNthCalledWith(2, "status", "active");
      expect(query.order).toHaveBeenCalledWith("created_at", {
        ascending: false,
      });
      expect(query.limit).toHaveBeenCalledWith(1);
      expect(result).toEqual(pelada);
    });
    it("should return null when not´s pelada active", async () => {
      query.maybeSingle.mockResolvedValueOnce({
        data: { data: null },
        error: null,
      });

      const result = await findActiveByOwnerId("user-1");

      expect(result).toBeNull();
    });
    it("should return the error most owner´s recent active pelada", async () => {
      const error = new Error("Database error");
      query.maybeSingle.mockResolvedValueOnce({
        data: null,
        error,
      });

      await expect(findActiveByOwnerId("user-1")).rejects.toBe(error);
    });
  });

  describe("create", () => {
    it("should create pelada with status active and return data correctly", async () => {
      const pelada = makePeladaMock();

      query.single.mockResolvedValueOnce({
        data: { data: pelada },
        error: null,
      });

      const result = await create("user-1", pelada);

      expect(from).toHaveBeenCalledWith("peladas");
      expect(query.insert).toHaveBeenCalledWith({
        id: pelada.id,
        owner_id: "user-1",
        status: "active",
        data: pelada,
      });
      expect(query.select).toHaveBeenCalledWith("data");
      expect(result).toEqual(pelada);
    });

    it("should return error in create of pelada", async () => {
      const error = new Error("Database error");

      const pelada = makePeladaMock();

      query.single.mockResolvedValueOnce({
        data: pelada,
        error,
      });

      await expect(create("user-1", pelada)).rejects.toBe(error);
    });
  });

  describe("update", () => {
    it("should update pelada correctly", async () => {
      const pelada = makePeladaMock();

      query.single.mockResolvedValueOnce({
        data: pelada,
        error: null,
      });

      const result = await update("user-1", pelada, { status: "active" });

      const options = { status: "active" };

      expect(from).toHaveBeenCalledWith("peladas");
      expect(query.update).toHaveBeenCalledWith({
        data: pelada,
        ...options,
        updated_at: new Date().toISOString(),
      });
      expect(query.eq).toHaveBeenNthCalledWith(1, "id", pelada.id);
      expect(query.eq).toHaveBeenNthCalledWith(2, "owner_id", "user-1");
      expect(query.eq).toHaveBeenNthCalledWith(3, "status", "active");
      expect(result.data).toEqual(pelada);
    });

    it("should return erro in update pelada", async () => {
      const pelada = makePeladaMock();

      const error = new Error("Database error");

      query.single.mockResolvedValueOnce({
        data: null,
        error,
      });

      await expect(update("user-1", pelada, { status: "active" })).rejects.toBe(
        error,
      );
    });
  });
});

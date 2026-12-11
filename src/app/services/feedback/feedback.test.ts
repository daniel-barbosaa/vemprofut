import { beforeEach, describe, expect, it, vi } from "vitest";
import { feedbackService } from ".";

const { query, from } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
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

describe("feedback services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.values(query).forEach((method) => method.mockReturnValue(query));
  });

  describe("getAll", () => {
    it("should return data correctly", async () => {
      const feedback = {
        id: "1",
        category: "Sugestão",
        user_id: "user-123",
        name: "João Silva",
        email: "joao@email.com",
        created_at: new Date(),
        message: "Gostaria de sugerir algumas melhorias para a plataforma.",
      };

      query.overrideTypes.mockResolvedValueOnce({
        data: [feedback],
        error: null,
      });

      const result = await feedbackService.getAll();

      expect(result).toEqual([feedback]);
      expect(query.select).toHaveBeenCalledWith("*");
      expect(from).toHaveBeenCalledWith("feedback");
    });

    it("should return error", async () => {
      const error = new Error("Database error");

      query.overrideTypes.mockResolvedValueOnce({
        data: null,
        error,
      });

      await expect(feedbackService.getAll()).rejects.toBe(error);
    });
  });

  describe("create", () => {
    it("should create feedback correctly", async () => {
      const feedback = {
        id: "1",
        category: "Sugestão",
        user_id: "user-123",
        name: "João Silva",
        email: "joao@email.com",
        created_at: new Date(),
        message: "Gostaria de sugerir algumas melhorias para a plataforma.",
      };

      query.insert.mockResolvedValueOnce({
        data: [feedback],
        error: null,
      });

      const result = await feedbackService.create(
        {
          userId: "user-123",
          name: "João Silva",
          email: "joao@email.com",
        },
        feedback,
      );

      expect(result.data).toStrictEqual([feedback]);
      expect(from).toHaveBeenCalledWith("feedback");
      expect(query.insert).toHaveBeenCalledWith({
        ...feedback,
      });
    });

    it("should return error", async () => {
      const error = new Error("Database error");
      query.insert.mockResolvedValueOnce({
        data: [],
        error,
      });

      const feedback = {
        id: "1",
        category: "Sugestão",
        user_id: "user-123",
        name: "João Silva",
        email: "joao@email.com",
        created_at: new Date(),
        message: "Gostaria de sugerir algumas melhorias para a plataforma.",
      };

      const result = await feedbackService.create(
        {
          userId: "user-123",
          name: "João Silva",
          email: "joao@email.com",
        },
        feedback,
      );

      expect(result.error).toEqual(error);
    });
  });
});

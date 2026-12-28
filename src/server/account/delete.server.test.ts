import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));

import { deleteAccount, type DeleteAccountDeps } from "./delete.server";

let steps: string[];

function deps(over: Partial<DeleteAccountDeps> = {}): DeleteAccountDeps {
  const query = {
    select: () => query,
    eq: () => query,
    order: async () => ({
      data: [
        { id: "w1", name: "One" },
        { id: "w2", name: null },
      ],
      error: null,
    }),
  };
  return {
    db: {
      from: () => query,
      auth: {
        admin: {
          deleteUser: async (id: string) => {
            steps.push(`user ${id}`);
            return { error: null };
          },
        },
      },
    } as unknown as DeleteAccountDeps["db"],
    isStaff: async () => false,
    hasPlan: async () => true,
    endPlan: async () => {
      steps.push("plan");
      return true;
    },
    deleteWorkspace: async (id) => {
      steps.push(`brand ${id}`);
    },
    revokeApple: async (code) => {
      steps.push(`apple ${code}`);
    },
    ...over,
  };
}

describe("deleteAccount", () => {
  beforeEach(() => {
    steps = [];
  });

  it("ends the plan, then the brands, then the sign-in", async () => {
    await deleteAccount({ userId: "u", confirmation: "DELETE" }, deps());
    expect(steps).toEqual(["plan", "brand w1", "brand w2", "user u"]);
    steps = [];
    await deleteAccount({ userId: "u", confirmation: "DELETE", appleCode: "c" }, deps());
    expect(steps).toEqual(["plan", "apple c", "brand w1", "brand w2", "user u"]);
  });

  it("deletes nothing without the typed word or for staff", async () => {
    await expect(deleteAccount({ userId: "u", confirmation: "yes" }, deps())).rejects.toThrow(
      /DELETE/,
    );
    await expect(
      deleteAccount({ userId: "u", confirmation: "DELETE" }, deps({ isStaff: async () => true })),
    ).rejects.toThrow(/staff/);
    expect(steps).toEqual([]);
  });

  it("deletes nothing while the plan could still charge", async () => {
    const endPlan = async () => {
      throw new Error("Stripe is down");
    };
    await expect(
      deleteAccount({ userId: "u", confirmation: "DELETE" }, deps({ endPlan })),
    ).rejects.toThrow("Stripe is down");
    expect(steps).toEqual([]);
  });

  it("keeps the sign-in when a brand can't be deleted, so it can be tried again", async () => {
    const deleteWorkspace = async () => {
      throw new Error("order in progress");
    };
    await expect(
      deleteAccount({ userId: "u", confirmation: "DELETE" }, deps({ deleteWorkspace })),
    ).rejects.toThrow("order in progress");
    expect(steps).toEqual(["plan"]);
  });
});

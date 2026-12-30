import { describe, expect, it } from "vitest";
import { handle } from "./demo";

const call = async (method: string, path: string, body?: unknown) => {
  const res = handle(method, new URL(path, "http://localhost:8787"), body);
  return { status: res.status, data: await res.json() };
};

describe("API de démonstration", () => {
  it("remplit les 7 derniers jours de commandes", async () => {
    const { data } = await call("GET", "/orders");
    const days = new Set(data.map((o: { createdAt: string }) => new Date(o.createdAt).toDateString()));
    expect(days.size).toBe(7);
  });

  it("calcule le total et suit la machine à états", async () => {
    const menu = (await call("GET", "/menu-items")).data;
    const customer = (await call("GET", "/customers")).data[0];
    const dish = menu.find((m: { available: boolean }) => m.available);
    const created = await call("POST", "/orders", { customerId: customer.id, items: [{ menuItemId: dish.id, quantity: 2 }] });
    expect(created.status).toBe(201);
    expect(created.data.totalCents).toBe(dish.priceCents * 2);
    expect((await call("PATCH", `/orders/${created.data.id}/status`, { status: "completed" })).status).toBe(400);
    expect((await call("PATCH", `/orders/${created.data.id}/status`, { status: "accepted" })).data.status).toBe("accepted");
  });

  it("refuse un plat indisponible et cache un plat archivé", async () => {
    const menu = (await call("GET", "/menu-items")).data;
    const off = menu.find((m: { available: boolean }) => !m.available);
    const customer = (await call("GET", "/customers")).data[0];
    const refused = await call("POST", "/orders", { customerId: customer.id, items: [{ menuItemId: off.id, quantity: 1 }] });
    expect(refused.data.code).toBe("ITEM_UNAVAILABLE");
    await call("DELETE", `/menu-items/${off.id}`);
    expect((await call("GET", "/menu-items")).data).toHaveLength(menu.length - 1);
  });
});

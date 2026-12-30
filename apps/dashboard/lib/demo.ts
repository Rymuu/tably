// Version de démonstration (GitHub Pages) : il n'y a pas de serveur, donc on
// répond aux appels de l'API ici, avec les mêmes règles que services/backend.
// Les données sont inventées et restent dans le navigateur ; elles repartent
// à zéro chaque jour, pour que les graphiques des 7 derniers jours soient remplis.

export const isDemo = process.env.EXPO_PUBLIC_DEMO === "1";

const API = "http://localhost:8787";
const KEY = "tably-demo";

type MenuItem = {
  id: string; categoryId: string; name: string; description: string | null;
  priceCents: number; available: boolean; imageUrl: string | null; createdAt: string; deleted?: boolean;
};
type Line = { id: string; menuItemId: string; nameSnapshot: string; unitPriceCents: number; quantity: number };
type Order = {
  id: string; customerId: string; status: string; totalCents: number;
  createdAt: string; updatedAt: string; items: Line[];
};
type Customer = { id: string; firstName: string; lastName: string; email: string; phone: string | null };
type Db = {
  day: string;
  categories: { id: string; name: string; sortOrder: number; createdAt: string }[];
  menu: MenuItem[];
  customers: Customer[];
  orders: Order[];
  settings: Record<string, unknown>;
};

// Mêmes transitions que services/backend/src/services/orders.ts
const TRANSITIONS: Record<string, string[]> = {
  pending: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};

const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function seed(): Db {
  // Hasard reproductible : tout le monde voit la même démo
  let state = 20260604;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const id = () => "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => between(0, 15).toString(16));

  const createdAt = now();
  const categories = ["Entrées", "Plats", "Desserts", "Boissons"].map((name, i) => ({ id: id(), name, sortOrder: i + 1, createdAt }));
  const photo = (name: string) => `https://images.unsplash.com/photo-${name}?w=400`;
  const dishes: [number, string, string | null, number, boolean, string][] = [
    [0, "Salade César", "Salade, poulet, parmesan, croûtons", 950, true, "1550304943-4f24f54ddde9"],
    [0, "Soupe à l'oignon", "Gratinée au fromage", 800, true, "1547592180-85f173990554"],
    [1, "Burger maison", "Bœuf, cheddar, frites", 1650, true, "1568901346375-23c9450c58cd"],
    [1, "Pizza Margherita", "Tomate, mozzarella, basilic", 1200, true, "1574071318508-1cdbab80d002"],
    [1, "Risotto aux champignons", "Champignons de saison", 1400, false, "1476124369491-e7addf5db371"],
    [2, "Tiramisu", "Recette maison", 700, true, "1571877227200-a0d98ea607e9"],
    [2, "Fondant au chocolat", "Cœur coulant", 750, true, "1606313564200-e75d5e30476c"],
    [3, "Coca-Cola", null, 350, true, "1554866585-cd94860890b7"],
    [3, "Eau minérale", null, 250, true, "1560023907-5f339617ea30"],
  ];
  const menu = dishes.map(([category, name, description, priceCents, available, image]) => ({
    id: id(), categoryId: categories[category].id, name, description, priceCents, available, imageUrl: photo(image), createdAt,
  }));
  const people: [string, string, string | null][] = [
    ["Marie", "Dupont", "0601020304"], ["Ahmed", "Benali", "0605060708"], ["Sophie", "Martin", null], ["Lucas", "Bernard", "0610111213"],
    ["Emma", "Petit", "0614151617"], ["Yanis", "Roux", null], ["Camille", "Garnier", "0618192021"], ["Noah", "Lefevre", "0622232425"],
  ];
  const customers = people.map(([firstName, lastName, phone]) => ({
    id: id(), firstName, lastName, phone, email: `${firstName}.${lastName}@example.com`.toLowerCase(),
  }));

  const sold = menu.filter((item) => item.available);
  const orders: Order[] = [];
  for (let ago = 6; ago >= 0; ago--) {
    for (let n = between(3, 6); n > 0; n--) {
      const date = new Date();
      date.setDate(date.getDate() - ago);
      // Aujourd'hui, les commandes datent des dernières heures
      if (ago) date.setHours(between(11, 22), between(0, 59), 0, 0);
      else date.setTime(Math.max(new Date().setHours(0, 0, 0, 0), date.getTime() - between(5, 150) * 60000));
      const items = Array.from({ length: between(1, 4) }, () => {
        const dish = sold[between(0, sold.length - 1)];
        return { id: id(), menuItemId: dish.id, nameSnapshot: dish.name, unitPriceCents: dish.priceCents, quantity: between(1, 3) };
      });
      const open = ["pending", "accepted", "preparing", "ready"];
      orders.push({
        id: id(), customerId: customers[between(0, customers.length - 1)].id,
        status: ago ? (random() < 0.12 ? "cancelled" : "completed") : open[n % open.length],
        totalCents: items.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
        createdAt: date.toISOString(), updatedAt: date.toISOString(), items,
      });
    }
  }
  const settings = { id: id(), prepTimeMinutes: 20, autoAccept: false, acceptingOrders: true, openingHours: null, updatedAt: createdAt };
  return { day: new Date().toDateString(), categories, menu, customers, orders, settings };
}

let db: Db | null = null;

function load(): Db {
  if (db) return db;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Db | null;
    if (saved?.day === new Date().toDateString()) db = saved;
  } catch {
    // Stockage illisible ou bloqué : on repart des données d'exemple
  }
  return (db ??= seed());
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Stockage bloqué : les changements durent le temps de la visite
  }
}

const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const missing = (what: string) => reply({ error: `${what} introuvable` }, 404);

const newestFirst = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt);
const summary = ({ items, ...order }: Order) => order;

function withStats(customer: Customer, orders: Order[]) {
  const own = orders.filter((o) => o.customerId === customer.id);
  return {
    ...customer,
    orderCount: own.length,
    totalSpentCents: own.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.totalCents, 0),
  };
}

function createOrder(data: Db, body: { customerId: string; items: { menuItemId: string; quantity: number }[] }) {
  const items: Line[] = [];
  for (const line of body.items) {
    const dish = data.menu.find((m) => m.id === line.menuItemId && !m.deleted);
    if (!dish) return reply({ error: `Plat introuvable : ${line.menuItemId}`, code: "ITEM_NOT_FOUND" }, 400);
    if (!dish.available) return reply({ error: `Plat indisponible : ${dish.name}`, code: "ITEM_UNAVAILABLE" }, 400);
    items.push({ id: uuid(), menuItemId: dish.id, nameSnapshot: dish.name, unitPriceCents: dish.priceCents, quantity: line.quantity });
  }
  const order: Order = {
    id: uuid(), customerId: body.customerId, status: "pending",
    totalCents: items.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0),
    createdAt: now(), updatedAt: now(), items,
  };
  data.orders.push(order);
  return reply(summary(order), 201);
}

export function handle(method: string, url: URL, body: any): Response {
  const data = load();
  const [, resource, id, action] = url.pathname.split("/");

  switch (`${method} ${resource}`) {
    case "GET categories":
      return reply(data.categories);

    case "GET menu-items":
      return reply(data.menu.filter((m) => !m.deleted));
    case "POST menu-items": {
      const dish = { description: null, available: true, imageUrl: null, ...body, id: uuid(), createdAt: now() };
      data.menu.push(dish);
      return reply(dish, 201);
    }
    case "PATCH menu-items":
    case "DELETE menu-items": {
      const dish = data.menu.find((m) => m.id === id && !m.deleted);
      if (!dish) return missing("Plat");
      if (method === "DELETE") {
        dish.deleted = true;
        return reply({ success: true });
      }
      return reply(Object.assign(dish, body));
    }

    case "GET orders": {
      if (id) {
        const order = data.orders.find((o) => o.id === id);
        return order ? reply(order) : missing("Commande");
      }
      const status = url.searchParams.get("status");
      return reply(data.orders.filter((o) => !status || o.status === status).sort(newestFirst).map(summary));
    }
    case "POST orders":
      return createOrder(data, body);
    case "PATCH orders": {
      const order = data.orders.find((o) => o.id === id);
      if (!order || action !== "status") return missing("Commande");
      if (!TRANSITIONS[order.status].includes(body.status)) {
        return reply({ error: `Transition interdite : ${order.status} → ${body.status}`, code: "INVALID_TRANSITION" }, 400);
      }
      Object.assign(order, { status: body.status, updatedAt: now() });
      return reply(summary(order));
    }

    case "GET customers": {
      if (!id) return reply(data.customers.map((c) => withStats(c, data.orders)));
      const customer = data.customers.find((c) => c.id === id);
      if (!customer) return missing("Client");
      const recentOrders = data.orders
        .filter((o) => o.customerId === id).sort(newestFirst).slice(0, 5)
        .map(({ id: orderId, status, totalCents, createdAt }) => ({ id: orderId, status, totalCents, createdAt }));
      return reply({ ...withStats(customer, data.orders), recentOrders });
    }

    case "GET settings":
      return reply(data.settings);
    case "PATCH settings":
      return reply(Object.assign(data.settings, body, { updatedAt: now() }));

    case "GET stats": {
      const sold = new Map<string, number>();
      data.orders.forEach((o) => o.items.forEach((l) => sold.set(l.menuItemId, (sold.get(l.menuItemId) ?? 0) + l.quantity)));
      const popular = data.menu
        .filter((m) => sold.has(m.id))
        .map(({ id: itemId, name, priceCents, imageUrl }) => ({ id: itemId, name, priceCents, imageUrl, orderCount: sold.get(itemId) ?? 0 }))
        .sort((a, b) => b.orderCount - a.orderCount);
      return reply(popular.slice(0, 5));
    }
    default:
      return missing("Page");
  }
}

if (isDemo && typeof window !== "undefined") {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const address = input instanceof Request ? input.url : String(input);
    if (!address.startsWith(API)) return realFetch(input, init);
    const method = init?.method ?? "GET";
    const response = handle(method, new URL(address), init?.body ? JSON.parse(String(init.body)) : undefined);
    if (method !== "GET") save();
    return response;
  };
}

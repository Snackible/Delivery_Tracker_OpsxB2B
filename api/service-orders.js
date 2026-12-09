import { getOrders } from "../lib/store.js";
import { send } from "../lib/http.js";

// Read-only order list for trusted server-to-server callers — currently Ops Inventory's
// dispatch form, which lets an operator tie a dispatch to a real B2B order. Authenticated
// the same way as cron-reminders.js: Authorization: Bearer <SERVICE_API_KEY>, not a user
// session, since the caller is another app, not a signed-in person. Returns only what a
// picker needs — no dates, no internal ops/urgent meta.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { error: "Method not allowed" });
  }
  const secret = process.env.SERVICE_API_KEY;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return send(res, 401, { error: "Unauthorized" });
  }
  try {
    const orders = await getOrders();
    const trimmed = orders.map((o) => ({
      ref: o.ref,
      client: o.client,
      kind: o.kind,
      products: o.products,
      status: o.status,
    }));
    return send(res, 200, { orders: trimmed });
  } catch (err) {
    console.error("[service-orders]", err);
    return send(res, 500, { error: err.message });
  }
}

import { isAdmin, getAdmin, adminCanAccess, getUserById, emitToAdmins, db, save } from "@/lib/db";
import { remote, remoteOn } from "@/lib/remote";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const _a = await isAdmin(); if (!_a) return Response.json({ success: false }, { status: 401 });
  let b = {};
  try { b = await req.json(); } catch {}
  const userId = Number(b.userId);
  const u = await getUserById(userId);
  if (!u) return Response.json({ success: false }, { status: 404 });
  const admin = await getAdmin();
  if (!adminCanAccess(admin, u)) return Response.json({ success: false, error: "Not your user" }, { status: 403 });
  let ok;
  if (remoteOn) {
    ok = await remote.markUnread(userId);
  } else {
    const lastUserMsg = [...(db.messages[userId] || [])].reverse().find((m) => m.sender === "user");
    ok = !!lastUserMsg;
    if (ok) { lastUserMsg.read_at = null; save(); }
  }
  if (!ok) return Response.json({ success: false, error: "No customer message to mark" }, { status: 400 });
  emitToAdmins(u, "user", { user: u });
  return Response.json({ success: true });
}

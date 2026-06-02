import type { Config } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { emailsAutorizados } from "../../db/schema.js";

export default async (req: Request) => {
  const url = new URL(req.url);

  if (req.method === "GET") {
    const rows = await db.select().from(emailsAutorizados);
    return Response.json(rows);
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => null);
    const email = body?.email;
    if (!email) return Response.json({ error: "E-mail obrigatório." }, { status: 400 });
    const emailLc = String(email).toLowerCase();
    await db.insert(emailsAutorizados).values({ email: emailLc }).onConflictDoNothing();
    return Response.json({ email: emailLc }, { status: 201 });
  }

  if (req.method === "DELETE") {
    const email = url.searchParams.get("email");
    if (!email) return Response.json({ error: "E-mail obrigatório." }, { status: 400 });
    await db.delete(emailsAutorizados).where(eq(emailsAutorizados.email, email.toLowerCase()));
    return new Response(null, { status: 204 });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/emails-autorizados",
};

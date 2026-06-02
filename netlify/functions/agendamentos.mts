import type { Config, Context } from "@netlify/functions";
import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { agendamentos, emailsAutorizados } from "../../db/schema.js";

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);

  // Lista agendamentos. Aceita filtros opcionais ?data= e ?esporte=
  // (usados pela página pública para calcular horários ocupados).
  if (req.method === "GET") {
    const data = url.searchParams.get("data");
    const esporte = url.searchParams.get("esporte");
    const conds = [];
    if (data) conds.push(eq(agendamentos.data, data));
    if (esporte) conds.push(eq(agendamentos.esporte, esporte));
    const rows = conds.length
      ? await db.select().from(agendamentos).where(and(...conds))
      : await db.select().from(agendamentos);
    return Response.json(rows);
  }

  // Cria um novo agendamento. Só permite e-mails previamente autorizados
  // e impede reservas duplicadas para a mesma data/esporte/horário.
  if (req.method === "POST") {
    const body = await req.json().catch(() => null);
    const { nome, email, whatsapp, identificador, esporte, data, hora } = body || {};
    if (!nome || !email || !whatsapp || !identificador || !esporte || !data || !hora) {
      return Response.json({ error: "Campos obrigatórios ausentes." }, { status: 400 });
    }

    const emailLc = String(email).toLowerCase();
    const [autorizado] = await db
      .select()
      .from(emailsAutorizados)
      .where(eq(emailsAutorizados.email, emailLc));
    if (!autorizado) {
      return Response.json({ error: "Apenas Líderes podem agendar." }, { status: 403 });
    }

    const [conflito] = await db
      .select()
      .from(agendamentos)
      .where(
        and(
          eq(agendamentos.data, String(data)),
          eq(agendamentos.esporte, String(esporte)),
          eq(agendamentos.hora, String(hora)),
        ),
      );
    if (conflito) {
      return Response.json({ error: "Horário já reservado." }, { status: 409 });
    }

    const [novo] = await db
      .insert(agendamentos)
      .values({
        nome: String(nome).trim(),
        email: emailLc,
        whatsapp: String(whatsapp),
        identificador: String(identificador),
        esporte: String(esporte),
        data: String(data),
        hora: String(hora),
      })
      .returning();
    return Response.json(novo, { status: 201 });
  }

  // Remove um agendamento pelo id.
  if (req.method === "DELETE") {
    const id = Number(context.params.id);
    if (!id) return Response.json({ error: "ID inválido." }, { status: 400 });
    await db.delete(agendamentos).where(eq(agendamentos.id, id));
    return new Response(null, { status: 204 });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: ["/api/agendamentos", "/api/agendamentos/:id"],
};

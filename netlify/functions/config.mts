import type { Config } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { configuracoes } from "../../db/schema.js";

// Retorna a configuração de duração dos horários (em minutos).
export default async () => {
  const [row] = await db
    .select()
    .from(configuracoes)
    .where(eq(configuracoes.chave, "tempo_slot"));
  const tempo = row ? Number(row.valor) : 60;
  return Response.json({ tempo_slot: tempo > 0 ? tempo : 60 });
};

export const config: Config = {
  path: "/api/config",
  method: "GET",
};

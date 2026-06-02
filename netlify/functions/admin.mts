import type { Config, Context } from "@netlify/functions";
import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { admins } from "../../db/schema.js";

// Autenticação e gestão básica de administradores.
// Observação: as senhas são comparadas em texto puro para manter
// compatibilidade com o fluxo original do projeto.
export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const action = context.params.action;
  const body = await req.json().catch(() => ({}));

  if (action === "login") {
    const { email, senha } = body;
    if (!email || !senha) {
      return Response.json({ error: "Informe e-mail e senha." }, { status: 400 });
    }
    const [row] = await db
      .select()
      .from(admins)
      .where(
        and(
          eq(admins.email, String(email).toLowerCase()),
          eq(admins.senhaHash, String(senha)),
          eq(admins.status, "ativo"),
        ),
      );
    if (!row) {
      return Response.json(
        { error: "Credenciais inválidas ou usuário não ativo." },
        { status: 401 },
      );
    }
    return Response.json({
      id: row.id,
      nome: row.nome,
      email: row.email,
      funcao: row.funcao,
      status: row.status,
    });
  }

  if (action === "cadastro") {
    const { nome, email, funcao } = body;
    if (!nome || !email || !funcao) {
      return Response.json({ error: "Preencha todos os campos." }, { status: 400 });
    }
    try {
      await db.insert(admins).values({
        nome: String(nome).trim(),
        email: String(email).toLowerCase(),
        funcao: String(funcao).trim(),
        status: "pendente",
      });
    } catch {
      return Response.json(
        { error: "E-mail já cadastrado ou erro no cadastro." },
        { status: 409 },
      );
    }
    return Response.json({ ok: true }, { status: 201 });
  }

  if (action === "definir-senha") {
    const { email, senha } = body;
    if (!email || !senha || String(senha).length < 6) {
      return Response.json(
        { error: "Senha deve ter ao menos 6 caracteres." },
        { status: 400 },
      );
    }
    await db
      .update(admins)
      .set({ senhaHash: String(senha), status: "ativo" })
      .where(eq(admins.email, String(email).toLowerCase()));
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Ação desconhecida." }, { status: 404 });
};

export const config: Config = {
  path: "/api/admin/:action",
};

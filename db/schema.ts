import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// Configurações gerais do sistema (ex.: tempo_slot = duração de cada horário em minutos)
export const configuracoes = pgTable("configuracoes", {
  chave: text().primaryKey(),
  valor: text().notNull(),
});

// E-mails autorizados a realizar agendamentos (somente líderes)
export const emailsAutorizados = pgTable("emails_autorizados", {
  email: text().primaryKey(),
});

// Agendamentos das quadras
export const agendamentos = pgTable("agendamentos", {
  id: serial().primaryKey(),
  nome: text().notNull(),
  email: text().notNull(),
  whatsapp: text().notNull(),
  identificador: text().notNull(),
  esporte: text().notNull(),
  data: text().notNull(),
  hora: text().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Administradores do painel
export const admins = pgTable("admins", {
  id: serial().primaryKey(),
  nome: text().notNull(),
  email: text().notNull().unique(),
  funcao: text().notNull(),
  senhaHash: text("senha_hash"),
  status: text().notNull().default("pendente"),
  createdAt: timestamp("created_at").defaultNow(),
});

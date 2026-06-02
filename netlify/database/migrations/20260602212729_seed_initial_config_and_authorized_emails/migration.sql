-- Seed inicial: configuração padrão e e-mails autorizados (líderes)
INSERT INTO "configuracoes" ("chave", "valor") VALUES ('tempo_slot', '60')
  ON CONFLICT ("chave") DO NOTHING;
--> statement-breakpoint
INSERT INTO "emails_autorizados" ("email") VALUES
  ('pastor@arena.com'),
  ('coordenador@arena.com'),
  ('lider@arena.com'),
  ('lgf@arena.com'),
  ('teste@arena.com')
  ON CONFLICT ("email") DO NOTHING;

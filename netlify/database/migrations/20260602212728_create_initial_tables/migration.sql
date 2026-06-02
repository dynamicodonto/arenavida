CREATE TABLE "admins" (
	"id" serial PRIMARY KEY,
	"nome" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"funcao" text NOT NULL,
	"senha_hash" text,
	"status" text DEFAULT 'pendente' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "agendamentos" (
	"id" serial PRIMARY KEY,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"whatsapp" text NOT NULL,
	"identificador" text NOT NULL,
	"esporte" text NOT NULL,
	"data" text NOT NULL,
	"hora" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "configuracoes" (
	"chave" text PRIMARY KEY,
	"valor" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "emails_autorizados" (
	"email" text PRIMARY KEY
);

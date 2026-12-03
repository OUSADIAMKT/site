"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { SHEET_ENDPOINT_MENTORIA_ESPERA } from "@/lib/site";
import { inscreverListaEsperaMentoria } from "@/lib/mentoria-espera";
import {
  Armadilha,
  caiuNaArmadilha,
  Field,
  FormError,
  Input,
  LinkPolitica,
} from "@/components/forms/fields";

/** Lista de espera da Mentoria em Turma — nome, e-mail e WhatsApp, direto pro e-mail da Juh. */
export function ListaEsperaMentoriaForm({ className = "" }: { className?: string }) {
  const [estado, setEstado] = useState<"idle" | "ok" | "erro">("idle");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;

    if (
      nome.trim().length < 2 ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      whatsapp.trim().length < 8
    ) {
      setEstado("erro");
      return;
    }

    // Robô na armadilha: finge que deu certo e não grava.
    if (caiuNaArmadilha(form)) {
      setEstado("ok");
      return;
    }

    if (!inscreverListaEsperaMentoria(nome, email, whatsapp)) {
      setEstado("erro");
      return;
    }

    setEstado("ok");
    setNome("");
    setEmail("");
    setWhatsapp("");
  }

  if (estado === "ok") {
    return (
      <p className={`card-surface p-6 text-sm text-foreground ${className}`}>
        Pronto, {nome || "você"}! Você está na lista de espera da Turma 04. A
        Juh te avisa assim que abrir. ✅
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`space-y-5 ${className}`}>
      <Armadilha />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="le-nome" label="Seu nome" required full>
          <Input
            id="le-nome"
            name="nome"
            required
            autoComplete="name"
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setEstado("idle");
            }}
          />
        </Field>
        <Field id="le-email" label="Seu e-mail" required>
          <Input
            id="le-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setEstado("idle");
            }}
          />
        </Field>
        <Field id="le-whatsapp" label="Seu WhatsApp (com DDD)" required>
          <Input
            id="le-whatsapp"
            name="whatsapp"
            type="tel"
            required
            autoComplete="tel"
            placeholder="(00) 00000-0000"
            value={whatsapp}
            onChange={(e) => {
              setWhatsapp(e.target.value);
              setEstado("idle");
            }}
          />
        </Field>
      </div>

      <FormError show={estado === "erro" && Boolean(SHEET_ENDPOINT_MENTORIA_ESPERA)} />

      <button type="submit" className="btn btn-primary w-full justify-center sm:w-auto">
        Quero entrar na lista de espera <ArrowRight size={16} />
      </button>

      <p className="font-mono text-xs leading-relaxed text-cinza-ink">
        Ao enviar, você concorda com a <LinkPolitica />. A gente só usa seus
        dados pra avisar sobre a Turma 04.
      </p>

      {estado === "erro" && !SHEET_ENDPOINT_MENTORIA_ESPERA && (
        <p role="alert" className="font-mono text-xs text-destructive">
          Lista de espera ainda não conectada. Chama no WhatsApp que a gente
          te inclui.
        </p>
      )}
    </form>
  );
}

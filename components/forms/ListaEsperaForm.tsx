"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { inscreverListaEspera } from "@/lib/lista-espera";
import {
  Armadilha,
  caiuNaArmadilha,
  Field,
  FormError,
  Input,
  LinkPolitica,
} from "@/components/forms/fields";

/** Lista de espera de um produto encerrado: nome, e-mail e WhatsApp. */
export function ListaEsperaForm({
  produto,
  className = "",
}: {
  produto: string;
  className?: string;
}) {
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

    if (!inscreverListaEspera(produto, nome, email, whatsapp)) {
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
        Pronto, {nome || "você"}! Você está na lista de espera. A gente te
        avisa no WhatsApp assim que abrir a próxima turma. ✅
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`space-y-5 ${className}`}>
      <Armadilha />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="lista-nome" label="Seu nome" required full>
          <Input
            id="lista-nome"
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
        <Field id="lista-email" label="Seu e-mail" required>
          <Input
            id="lista-email"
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
        <Field id="lista-whatsapp" label="Seu WhatsApp (com DDD)" required>
          <Input
            id="lista-whatsapp"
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

      <FormError show={estado === "erro"} />

      <button type="submit" className="btn btn-primary w-full justify-center sm:w-auto">
        Quero entrar na lista de espera <ArrowRight size={16} />
      </button>

      <p className="font-mono text-xs leading-relaxed text-cinza-ink">
        Ao enviar, você concorda com a <LinkPolitica />. A gente só usa seus
        dados pra avisar sobre a próxima turma de {produto}.
      </p>
    </form>
  );
}

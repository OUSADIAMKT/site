// O 05-ltv-reversao.sql tem de devolver o banco ao que era antes do 05 (é o plano
// B se algo der errado na VPS), e o 05 tem de poder entrar de novo depois.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

const arquivo = (nome) => readFileSync(new URL(`../banco/${nome}.sql`, import.meta.url), "utf8");

async function retrato(pg) {
  const q = async (sql) => (await pg.query(sql)).rows.map((r) => Object.values(r)[0]);
  return {
    tabelas: await q(`select tablename from pg_tables where schemaname = 'public' order by 1`),
    visoes: await q(`select viewname from pg_views where schemaname = 'public' order by 1`),
    funcoes: await q(`select p.oid::regprocedure::text from pg_proc p join pg_namespace s on s.oid = p.pronamespace
                       where s.nspname = 'public' order by 1`),
    colunas: await q(`select table_name || '.' || column_name from information_schema.columns
                       where table_schema = 'public' order by 1`),
    gatilhos: await q(`select event_object_table || '.' || trigger_name from information_schema.triggers
                        where trigger_schema = 'public' order by 1`),
    restricoes: await q(`select conrelid::regclass::text || '.' || conname from pg_constraint
                          where connamespace = 'public'::regnamespace order by 1`),
  };
}

test("a reversão devolve o banco ao estado de antes do 05, e o 05 entra de novo", async () => {
  const pg = new PGlite({ extensions: { pgcrypto, uuid_ossp } });
  try {
    for (const f of ["00-base", "01-esquema", "02-ousadia", "03-permissoes", "04-semente-ousadia"]) {
      await pg.exec(arquivo(f));
    }
    const antes = await retrato(pg);

    await pg.exec(arquivo("05-ltv"));
    await pg.exec(arquivo("03-permissoes"));
    const com05 = await retrato(pg);
    assert.ok(com05.tabelas.length > antes.tabelas.length, "o 05 acrescenta tabelas");

    await pg.exec(arquivo("05-ltv-reversao"));
    const depois = await retrato(pg);
    assert.deepEqual(depois, antes);

    await pg.exec(arquivo("05-ltv"));
    await pg.exec(arquivo("03-permissoes"));
    assert.deepEqual(await retrato(pg), com05, "de volta ao mesmo estado");
  } finally {
    await pg.close();
  }
});

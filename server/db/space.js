// db.forSpace(spaceId): the only way to reach a space's data.
//
// `forSpace(db, spaceId)` returns a handle shaped like the drizzle database (select, insert,
// update, delete, transaction, execute) that keeps every query inside one space:
// - selects, updates and deletes on a space table get `space_id = <id>` added to their WHERE,
//   whether or not they call .where() (joined space tables get it in their ON);
// - inserts get `space_id` filled in, and conflict targets on a space table gain `space_id`;
// - an update can never move a row to another space.
// Raw SQL (`execute`) passes through untouched: it must name `space_id` itself, and the guard below
// fails any statement on a space table that doesn't.
//
// The guard (`spaceGuard()`) is drizzle's query logger: it sees every statement, inside
// transactions too, and throws on one that touches a space table without `space_id`. Development
// and the tests run with it on (server/db/client.js, scripts/test-support/db.mjs).

import { and, eq, getTableColumns, getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import * as schema from "./schema.js";

const isTable = (value) => is(value, PgTable);

// Tables whose rows belong to one space. `space_members` (who is in which space) and `reports`
// (which outlive a space) carry a space id but aren’t a space’s data, nor `invites` (the space an
// accepted invite made), nor a legal hold and its copies (phase 6b, lib/holds.js: moderation's, and
// they outlive the space), nor moderation's log of what it did (lists/100, lib/moderation.js: it
// outlives the space too, and holds ids only).
const NOT_SPACE_DATA = new Set(["space_members", "reports", "invites", "legal_holds", "held_items", "moderation_actions"]);
export const SPACE_TABLES = new Set(
  Object.values(schema)
    .filter((table) => isTable(table) && "spaceId" in getTableColumns(table) && !NOT_SPACE_DATA.has(getTableName(table)))
    .map(getTableName),
);

export const isSpaceTable = (table) => isTable(table) && SPACE_TABLES.has(getTableName(table));

// Builders whose WHERE we own. Drizzle's builders mutate themselves and return `this`, so one
// proxy follows the whole chain; awaiting (or rendering) it without a .where() adds the scope.
const RUNS = new Set(["then", "execute", "toSQL", "getSQL", "prepare", "_prepare", "iterator"]);

function scoped(builder, scopeFor, table) {
  let whereSet = false;
  const ensure = () => {
    if (!whereSet && table) builder.where(scopeFor(table));
    whereSet = true;
  };
  const proxy = new Proxy(builder, {
    get(target, prop) {
      if (prop === "where") {
        return (condition) => {
          whereSet = true;
          target.where(table ? and(scopeFor(table), condition) : condition);
          return proxy;
        };
      }
      if (prop === "innerJoin" || prop === "leftJoin" || prop === "rightJoin" || prop === "fullJoin") {
        return (joined, on) => {
          const scope = isSpaceTable(joined) ? scopeFor(joined) : undefined;
          target[prop](joined, scope && typeof on !== "function" ? and(on, scope) : on);
          return proxy;
        };
      }
      if (RUNS.has(prop)) ensure();
      const value = Reflect.get(target, prop, target);
      if (typeof value !== "function") return value;
      return (...args) => {
        const out = value.apply(target, args);
        return out === target ? proxy : out;
      };
    },
  });
  return proxy;
}

const withTarget = (table, config, spaceColumn) => {
  if (!config?.target) return config;
  const targets = Array.isArray(config.target) ? config.target : [config.target];
  return targets.includes(spaceColumn) ? config : { ...config, target: [spaceColumn, ...targets] };
};

/** A database handle that can only see and change one space's rows. */
export function forSpace(db, spaceId) {
  if (typeof spaceId !== "string" || !spaceId) throw new Error("forSpace needs a space id");
  const scopeFor = (table) => (isSpaceTable(table) ? eq(table.spaceId, spaceId) : undefined);
  const noMove = (table, values) => {
    if (isSpaceTable(table) && values && "spaceId" in values && values.spaceId !== spaceId) throw new Error("A row can't move to another space");
    return values;
  };
  const stamp = (table, row) => (isSpaceTable(table) ? { ...noMove(table, row), spaceId } : row);

  const insert = (table) => {
    const builder = db.insert(table);
    return {
      values(rows) {
        const base = builder.values(Array.isArray(rows) ? rows.map((row) => stamp(table, row)) : stamp(table, rows));
        if (!isSpaceTable(table)) return base;
        const proxy = new Proxy(base, {
          get(target, prop) {
            if (prop === "onConflictDoUpdate") return (config) => (target.onConflictDoUpdate({ ...withTarget(table, config, table.spaceId), set: noMove(table, config.set) }), proxy);
            if (prop === "onConflictDoNothing") return (config) => (target.onConflictDoNothing(withTarget(table, config, table.spaceId)), proxy);
            const value = Reflect.get(target, prop, target);
            if (typeof value !== "function") return value;
            return (...args) => {
              const out = value.apply(target, args);
              return out === target ? proxy : out;
            };
          },
        });
        return proxy;
      },
    };
  };

  const select = (method) => (fields) => {
    const builder = fields === undefined ? db[method]() : db[method](fields);
    return { from: (table) => scoped(builder.from(table), scopeFor, isSpaceTable(table) ? table : null) };
  };

  const handle = {
    spaceId,
    select: select("select"),
    selectDistinct: select("selectDistinct"),
    insert,
    update: (table) => ({ set: (values) => scoped(db.update(table).set(noMove(table, values)), scopeFor, isSpaceTable(table) ? table : null) }),
    delete: (table) => scoped(db.delete(table), scopeFor, isSpaceTable(table) ? table : null),
    /** Raw SQL: it must say `space_id = ${s.spaceId}` itself (the guard checks it). */
    execute: (query) => db.execute(query),
    transaction: (run, config) => db.transaction((tx) => run(forSpace(tx, spaceId)), config),
  };
  return Object.freeze(handle);
}

/** True for a handle made by forSpace (lib functions that need a space can check it). */
export const isSpaceHandle = (value) => Boolean(value && typeof value.spaceId === "string" && typeof value.select === "function" && Object.isFrozen(value));

// ---------- The guard ----------
const TABLE_REF = /\b(from|join|update|into)\s+"?([a-z_][a-z0-9_]*)"?/gi;

// Only conditions count: select lists, SET clauses and RETURNING lists can name space_id without
// limiting anything, so they're cut away before looking.
const conditionsOf = (text) =>
  text
    // A RETURNING list ends at the end of the statement or of its WITH part (`) ,` or `) INSERT`).
    .replace(/\breturning\b[\s\S]*?(?=\)\s*,|\)\s*(?:insert|select|update|delete)\b|$)/gi, "")
    .replace(/\bselect\b[\s\S]*?\bfrom\b/gi, "select from")
    .replace(/\bset\b[\s\S]*?(\bwhere\b|$)/gi, "set $1");

/** The space tables a statement touches without naming `space_id` for them (empty when it's fine). */
export function unscopedTables(statement) {
  const text = String(statement);
  const touched = new Set();
  for (const match of text.matchAll(TABLE_REF)) if (SPACE_TABLES.has(match[2])) touched.add(match[2]);
  if (!touched.size) return [];
  const conditions = conditionsOf(text);
  const missing = [];
  for (const table of touched) {
    const inserted = new RegExp(`into\\s+"?${table}"?\\s*\\(([^)]*)\\bspace_id\\b`, "i").test(text);
    const qualified = conditions.includes(`"${table}"."space_id"`) || new RegExp(`\\b${table}\\.space_id\\b`).test(conditions);
    // Raw SQL on a single space table may say plain `space_id`.
    const bare = touched.size === 1 && /\bspace_id\b/.test(conditions);
    if (!inserted && !qualified && !bare) missing.push(table);
  }
  return missing;
}

export class UnscopedQueryError extends Error {
  constructor(tables, statement) {
    super(`Unscoped query on ${tables.join(", ")}: every query on a space's data goes through db.forSpace(spaceId)`);
    this.name = "UnscopedQueryError";
    this.statement = String(statement).slice(0, 300);
  }
}

/** A drizzle logger that throws on any statement touching a space table without `space_id`. */
export function spaceGuard({ log } = {}) {
  return {
    logQuery(query, params) {
      log?.(query, params);
      const missing = unscopedTables(query);
      if (missing.length) throw new UnscopedQueryError(missing, query);
    },
  };
}

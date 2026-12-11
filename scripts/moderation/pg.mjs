// A very small Postgres client for the moderation tools, so this folder runs on its own (Node's
// built-ins only, no packages): one connection, simple queries, text results.
//
// - TLS: on by default. `sslmode=disable` in the address (or a localhost address) turns it off for a
//   local database. With PGSSLROOTCERT set to a CA file (Supabase's, from the project's database
//   settings) the server's certificate is checked against it; without it the connection is
//   encrypted but the certificate isn't checked (as `sslmode=require` does).
// - Sign-in: SCRAM-SHA-256 (Supabase's), with md5 and cleartext for local databases.
// - Results: every value is text (or null), as Postgres sends it.
import { createHash, createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import { readFileSync } from "node:fs";

const int32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeInt32BE(n);
  return b;
};
const cstr = (s) => Buffer.concat([Buffer.from(s, "utf8"), Buffer.from([0])]);
const message = (type, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from(type, "ascii"), int32(body.length + 4), body]);
};
const hmac = (key, text) => createHmac("sha256", key).update(text).digest();
const sha256 = (data) => createHash("sha256").update(data).digest();

/**
 * The SCRAM-SHA-256 client (RFC 5802, RFC 7677). `nonce` and `user` are for the RFC's test vector
 * only (Postgres takes the user from the startup message and ignores this one).
 * Returns { first, final(serverFirst) -> { message, check(serverFinal) } }.
 */
export function scram(password, nonce = randomBytes(18).toString("base64"), user = "") {
  const firstBare = `n=${user},r=${nonce}`;
  return {
    first: `n,,${firstBare}`,
    final(serverFirst) {
      const attrs = Object.fromEntries(serverFirst.split(",").map((part) => [part[0], part.slice(2)]));
      if (!attrs.r?.startsWith(nonce) || !attrs.s || !attrs.i) throw new Error("the database's sign-in answer wasn't understood");
      const salted = pbkdf2Sync(password.normalize("NFKC"), Buffer.from(attrs.s, "base64"), Number(attrs.i), 32, "sha256");
      const clientKey = hmac(salted, "Client Key");
      const withoutProof = `c=biws,r=${attrs.r}`;
      const auth = `${firstBare},${serverFirst},${withoutProof}`;
      const signature = hmac(sha256(clientKey), auth);
      const proof = Buffer.from(clientKey.map((byte, i) => byte ^ signature[i]));
      const expected = hmac(hmac(salted, "Server Key"), auth);
      return {
        message: `${withoutProof},p=${proof.toString("base64")}`,
        check(serverFinal) {
          const v = /(?:^|,)v=([^,]+)/.exec(serverFinal)?.[1];
          const got = v ? Buffer.from(v, "base64") : Buffer.alloc(0);
          if (got.length !== expected.length || !timingSafeEqual(got, expected)) throw new Error("the database didn't prove who it is");
        },
      };
    },
  };
}

/** Reads whole backend messages ({ type, body }) off a socket, in order. */
function reader(socket) {
  let buffer = Buffer.alloc(0);
  const waiting = [];
  const ready = [];
  let failure = null;
  const flush = () => {
    while (buffer.length >= 5) {
      const length = buffer.readInt32BE(1);
      if (buffer.length < 1 + length) break;
      ready.push({ type: String.fromCharCode(buffer[0]), body: buffer.subarray(5, 1 + length) });
      buffer = buffer.subarray(1 + length);
    }
    while (waiting.length && (ready.length || failure)) {
      const next = waiting.shift();
      if (ready.length) next.resolve(ready.shift());
      else next.reject(failure);
    }
  };
  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    flush();
  });
  const fail = (error) => {
    failure ??= error;
    flush();
  };
  socket.on("error", fail);
  socket.on("close", () => fail(new Error("the database closed the connection")));
  return () => new Promise((resolve, reject) => {
    waiting.push({ resolve, reject });
    flush();
  });
}

const errorText = (body) => {
  const fields = {};
  for (let at = 0; at < body.length && body[at] !== 0; ) {
    const end = body.indexOf(0, at + 1);
    fields[String.fromCharCode(body[at])] = body.subarray(at + 1, end).toString("utf8");
    at = end + 1;
  }
  return `${fields.S ?? "ERROR"}: ${fields.M ?? "the database refused"}${fields.C ? ` (${fields.C})` : ""}`;
};

function openSocket(host, port) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port }, () => resolve(socket));
    socket.once("error", reject);
  });
}

async function startTls(socket, host) {
  socket.write(Buffer.concat([int32(8), int32(80877103)]));
  const answer = await new Promise((resolve, reject) => {
    socket.once("data", (chunk) => resolve(chunk));
    socket.once("error", reject);
  });
  if (answer[0] !== 0x53) throw new Error("the database doesn't offer TLS (add sslmode=disable only for a local database)");
  const ca = process.env.PGSSLROOTCERT ? readFileSync(process.env.PGSSLROOTCERT) : undefined;
  return new Promise((resolve, reject) => {
    const secure = tls.connect({ socket, servername: net.isIP(host) ? undefined : host, ca, rejectUnauthorized: Boolean(ca) }, () => resolve(secure));
    secure.once("error", reject);
  });
}

/** Connects with a postgres:// address. Returns { query(sql) -> rows, end() }. */
export async function connect(address) {
  const url = new URL(address);
  const host = url.hostname;
  const port = Number(url.port || 5432);
  const user = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);
  const database = decodeURIComponent(url.pathname.slice(1)) || user;
  const local = /^(localhost|127\.0\.0\.1|::1)$/.test(host);
  const mode = url.searchParams.get("sslmode") ?? (local ? "disable" : "require");
  let socket = await openSocket(host, port);
  try {
    if (mode !== "disable") socket = await startTls(socket, host);
    return await signIn(socket, { user, password, database });
  } catch (error) {
    // A refused sign-in or TLS leaves nothing open behind it.
    socket.destroy();
    throw error;
  }
}

async function signIn(socket, { user, password, database }) {
  const next = reader(socket);

  const startup = Buffer.concat([int32(196608), cstr("user"), cstr(user), cstr("database"), cstr(database), cstr("client_encoding"), cstr("UTF8"), cstr("application_name"), cstr("ilov3u-moderation"), Buffer.from([0])]);
  socket.write(Buffer.concat([int32(startup.length + 4), startup]));

  let exchange = null;
  for (;;) {
    const { type, body } = await next();
    if (type === "E") throw new Error(errorText(body));
    if (type === "Z") break;
    if (type !== "R") continue; // ParameterStatus, BackendKeyData, notices
    const code = body.readInt32BE(0);
    if (code === 0) continue;
    if (code === 3) socket.write(message("p", cstr(password)));
    else if (code === 5) {
      const inner = createHash("md5").update(password + user).digest("hex");
      socket.write(message("p", cstr(`md5${createHash("md5").update(Buffer.concat([Buffer.from(inner), body.subarray(4, 8)])).digest("hex")}`)));
    } else if (code === 10) {
      const mechanisms = body.subarray(4).toString("utf8").split("\0");
      if (!mechanisms.includes("SCRAM-SHA-256")) throw new Error("the database wants a sign-in these tools don't speak");
      exchange = { client: scram(password) };
      const first = Buffer.from(exchange.client.first, "utf8");
      socket.write(message("p", cstr("SCRAM-SHA-256"), int32(first.length), first));
    } else if (code === 11) {
      exchange.final = exchange.client.final(body.subarray(4).toString("utf8"));
      socket.write(message("p", Buffer.from(exchange.final.message, "utf8")));
    } else if (code === 12) exchange.final.check(body.subarray(4).toString("utf8"));
    else throw new Error(`the database wants a sign-in these tools don't speak (${code})`);
  }

  return {
    async query(sql) {
      socket.write(message("Q", cstr(sql)));
      let fields = [];
      const rows = [];
      let failure = null;
      for (;;) {
        const { type, body } = await next();
        if (type === "T") {
          fields = [];
          let at = 2;
          for (let i = 0; i < body.readInt16BE(0); i += 1) {
            const end = body.indexOf(0, at);
            fields.push(body.subarray(at, end).toString("utf8"));
            at = end + 1 + 18;
          }
        } else if (type === "D") {
          const row = {};
          let at = 2;
          for (let i = 0; i < body.readInt16BE(0); i += 1) {
            const length = body.readInt32BE(at);
            at += 4;
            row[fields[i]] = length < 0 ? null : body.subarray(at, at + length).toString("utf8");
            if (length > 0) at += length;
          }
          rows.push(row);
        } else if (type === "E") failure = new Error(errorText(body));
        else if (type === "Z") break;
      }
      if (failure) throw failure;
      return rows;
    },
    end() {
      try {
        socket.end(message("X"));
      } catch {
        socket.destroy();
      }
    },
  };
}

/** A uuid for a query, checked (the tools only ever put uuids into their SQL). */
export function uuidLiteral(value) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value ?? ""))) throw new Error("not a uuid");
  return `'${String(value).toLowerCase()}'`;
}

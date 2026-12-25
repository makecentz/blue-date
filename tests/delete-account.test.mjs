import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { deleteAccount } from "../src/lib/delete-account.ts";

const me = "00000000-0000-0000-0000-000000000001";
const partner = "00000000-0000-0000-0000-000000000002";
const blueDate = { id: me, app_metadata: { signup_source: "blue-date" } };

/** Records calls and answers table reads from `tables`. */
function fakes({ profile, reports = 0, sessions = [], files = {} }) {
  const log = [];
  const from = (table) => {
    let write;
    const query = new Proxy({}, {
      get(_, method) {
        if (method === "then") return undefined;
        return (...args) => {
          if (["insert", "update", "delete"].includes(method)) write = [method, table, ...args];
          if (method === "throwOnError") {
            if (write) log.push(write);
            const data = { profiles: profile, matches: [{ id: "match" }], support_cases: [] }[table] ?? null;
            return Promise.resolve({ data, count: reports });
          }
          return query;
        };
      },
    });
    return query;
  };
  const db = {
    from,
    storage: {
      from: (bucket) => ({
        list: async (folder) => ({ data: (files[bucket + "/" + folder] ?? []).map((name) => ({ name })) }),
        remove: async (paths) => {
          log.push(["remove", bucket, ...paths]);
          const folder = bucket + "/" + paths[0].split("/")[0];
          files[folder] = [];
          return { data: paths };
        },
      }),
    },
    auth: { admin: { deleteUser: async (id) => { log.push(["deleteUser", id]); return {}; } } },
  };
  const stripe = {
    identity: { verificationSessions: {
      list: async function* () { yield* sessions; },
      redact: async (id) => log.push(["redact", id]),
    } },
    customers: {
      retrieve: async () => ({}),
      del: async (id) => log.push(["cancel", id]),
    },
  };
  return { db, stripe: () => stripe, log };
}
const member = { id: me, status: "approved", is_admin: false, stripe_customer_id: "cus_1" };

test("deleting an account ends billing and removes files before the member's records", async () => {
  const { db, stripe, log } = fakes({
    profile: member,
    sessions: [{ id: "vs_1", redaction: null }, { id: "vs_2", redaction: { status: "redacted" } }],
    files: { ["photos/" + me]: ["a.jpg"], "blue-date-chat/match": ["b"] },
  });
  assert.equal(await deleteAccount(db, stripe, blueDate), "deleted");
  assert.deepEqual(log, [
    ["redact", "vs_1"],
    ["cancel", "cus_1"],
    ["remove", "blue-date-chat", "match/b"],
    ["remove", "photos", me + "/a.jpg"],
    ["delete", "profiles"],
    ["deleteUser", me],
  ]);
});

test("nothing is deleted when billing can't be ended", async () => {
  const { db, log } = fakes({ profile: member });
  await assert.rejects(deleteAccount(db, () => { throw new Error("Stripe is down"); }, blueDate));
  assert.deepEqual(log, []);
});

test("a sign-in that another app may use is left for the team", async () => {
  const { db, stripe, log } = fakes({ profile: member });
  // Members can change user_metadata themselves, so it must not count.
  const user = { id: me, app_metadata: {}, user_metadata: { signup_source: "blue-date" } };
  assert.equal(await deleteAccount(db, stripe, user), "sign-in-kept");
  assert.ok(!log.some(([action]) => action === "deleteUser"));
  assert.equal(log.at(-1)[1], "support_cases");
});

test("banned, reported and staff accounts aren't erased automatically", async () => {
  for (const [change, reports, expected] of [
    [{ status: "banned" }, 0, "review"],
    [{}, 1, "review"],
    [{ is_admin: true }, 0, "staff"],
  ]) {
    const { db, stripe, log } = fakes({ profile: { ...member, ...change }, reports });
    assert.equal(await deleteAccount(db, stripe, blueDate), expected);
    assert.deepEqual(log.map(([action, table]) => [action, table]), expected === "review" ? [["insert", "support_cases"]] : []);
  }
});

test("the database lets a profile go and takes the member's records with it", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const rows = async (sql) => (await db.query(sql)).rows;
  await db.exec(`create role authenticated;create role anon;create role service_role bypassrls;
create schema auth;create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql as $$select '${me}'::uuid$$;
create schema storage;create table storage.objects(name text,bucket_id text);create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create function storage.foldername(text) returns text[] language sql as $$select array[$1]$$;
create publication supabase_realtime;`);
  for (const file of fs.readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort())
    await db.exec(fs.readFileSync("supabase/migrations/" + file, "utf8")
      .replace(/^create extension.*|^select cron.schedule.*/gim, ""));
  const blocking = await rows(`select conrelid::regclass::text as source, attname as col from pg_constraint
    join pg_attribute on attrelid=conrelid and attnum=conkey[1]
    where contype='f' and confdeltype in ('a','r') and confrelid in ('profiles'::regclass,'auth.users'::regclass)`);
  assert.deepEqual(blocking, []);
  await db.exec(`insert into auth.users values('${me}','one@example.invalid'),('${partner}','two@example.invalid');
insert into profiles(id,display_name,birthdate,gender,interested_in,city,state,status,tier)
select id,'Test','1990-01-01','woman',array['woman'],'Dallas','TX','approved','vip' from auth.users;
select credit_coins('${me}',4,'plan','test');
insert into likes(liker,likee,kind) values('${partner}','${me}','like'),('${me}','${partner}','like');
insert into messages(match_id,sender,body) select id,'${me}','Hello' from matches;
insert into support_cases(member,topic,details) values('${me}','Support','Help');`);
  assert.equal((await rows("select * from messages")).length, 1);
  await db.exec(`delete from profiles where id='${me}'`);
  for (const table of ["matches", "messages", "likes", "coin_ledger"])
    assert.equal((await rows("select * from " + table)).length, 0, table);
  assert.deepEqual(await rows("select member from support_cases"), [{ member: null }]);
  assert.equal((await rows("select id from profiles")).length, 1);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import config from "../next.config.ts";

const me = "00000000-0000-0000-0000-000000000001";
const victim = "00000000-0000-0000-0000-000000000002";

test("A signed-in attacker using the database API directly", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  // Unlike the other fixtures, this copies the broad default privileges Supabase applies.
  await db.exec(`create role authenticated;create role anon;create role service_role bypassrls;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
create schema auth;create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql as $$select '${me}'::uuid$$;
grant usage on schema auth to authenticated,anon;
create schema storage;create table storage.objects(name text,bucket_id text);
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;grant all on storage.objects to authenticated;
create publication supabase_realtime;`);
  for (const file of fs.readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(
      fs.readFileSync("supabase/migrations/" + file, "utf8")
        .replace(/^create extension.*|^select cron.schedule.*/gim, ""),
    );
  }
  await db.exec(`insert into auth.users values('${me}','one@example.invalid'),('${victim}','two@example.invalid');
insert into profiles(id,display_name,birthdate,gender,interested_in,city,state,status,tier)
select id,'Test','1990-01-01','woman',array['woman'],'Dallas','TX','approved','deluxe' from auth.users;
insert into matches(user_a,user_b) values('${me}','${victim}');`);
  const mid = (await db.query("select id from matches")).rows[0].id;
  const as = async (role, sql) => {
    await db.exec("set role " + role);
    try {
      return (await db.query(sql)).rows;
    } finally {
      await db.exec("reset role");
    }
  };
  const denied = (sql, role = "authenticated") => assert.rejects(as(role, sql), /permission denied|row-level security/, sql);

  await t.test("cannot change or delete other members through the public view", async () => {
    assert.equal((await as("authenticated", "select id from public_profiles")).length, 2);
    await denied(`update public_profiles set display_name='Hacked' where id='${victim}'`);
    await denied(`update public_profiles set id_verified=true where id='${me}'`);
    await denied(`delete from public_profiles where id='${victim}'`);
  });

  await t.test("cannot give themselves coins, membership, approval or staff access", async () => {
    for (const change of ["coins=999", "tier='vip'", "status='approved'", "is_admin=true", "id_verified=true"])
      await denied(`update profiles set ${change} where id='${me}'`);
    await denied(`select credit_coins('${me}',999,'x','y')`);
    await denied(`insert into coin_ledger(user_id,delta,reason) values('${me}',999,'x')`);
    await denied(`insert into matches(user_a,user_b) values('${me}','${victim}')`);
  });

  await t.test("cannot forge messages, staff replies or proof", async () => {
    await denied(`insert into messages(match_id,sender,body) values('${mid}','${victim}','Not me')`);
    await denied(`insert into messages(match_id,sender,body,created_at) values('${mid}','${me}','Hi','2020-01-01')`);
    await denied(`insert into support_cases(member,topic,details,response) values('${me}','Refund','x','Approved')`);
    await denied(`insert into trade_verifications(user_id,document_path,doc_type) values('${me}','${victim}/id.pdf','license')`);
  });

  await t.test("cannot publish unreviewed photos or read private payment status", async () => {
    await denied(`insert into storage.objects values('${me}/x.html','photos')`);
    await denied(`select is_paid('${victim}')`);
    const { rows } = await db.query("select id from storage.buckets where file_size_limit is null or allowed_mime_types is null");
    assert.deepEqual(rows, []);
  });

  await t.test("signed-out visitors can read only the published homepage text", async () => {
    const { rows } = await db.query(`select c.relname from pg_class c where c.relnamespace='public'::regnamespace
and c.relkind in ('r','v') and (has_table_privilege('anon',c.oid,'select,insert,update,delete')
or has_any_column_privilege('anon',c.oid,'select,insert,update'))`);
    assert.deepEqual(rows, [{ relname: "blue_date_homepage" }]);
  });

  await t.test("only the server can change the homepage picture", async () => {
    const path = "home/" + crypto.randomUUID() + ".jpg";
    await denied(`select blue_date_publish_homepage('${me}',0,'','','','${path}')`);
    await denied(`update blue_date_homepage set image='${path}'`);
    await db.query(`select blue_date_publish_homepage('${me}',0,'Hi','','','${path}')`);
    const { rows } = await db.query("select headline,intro,image,revision from blue_date_homepage");
    assert.deepEqual(rows, [{ headline: "Hi", intro: null, image: path, revision: 1 }]);
    await assert.rejects(db.query(`select blue_date_publish_homepage('${me}',0,'','','',null)`), /STALE_COPY/);
    await assert.rejects(db.query(`select blue_date_publish_homepage('${me}',1,'','','','${me}/a.jpg')`), /check constraint/);
  });

  await t.test("members have write access to no view and every table has row security", async () => {
    const { rows } = await db.query(`select relname from pg_class c where relnamespace='public'::regnamespace and
((relkind='v' and has_table_privilege('authenticated',c.oid,'insert,update,delete')) or (relkind='r' and not relrowsecurity))`);
    assert.deepEqual(rows, []);
  });

  await t.test("normal use still works and floods are stopped", async () => {
    const send = `insert into messages(match_id,sender,body,reply_to) values('${mid}','${me}','Hi',null) returning id,created_at`;
    for (let i = 0; i < 30; i++) await as("authenticated", send);
    await assert.rejects(as("authenticated", send), /TOO_MANY_REQUESTS/);
    await as("authenticated", `insert into reports(reporter,reported,reason,details) values('${me}','${victim}','scam','x')`);
    await as("authenticated", `insert into support_cases(member,topic,details) values('${me}','Safety','x')`);
    await as("authenticated", `insert into trade_verifications(user_id,document_path,doc_type) values('${me}','${me}/id.pdf','license')`);
    await as("authenticated", `insert into blocks(blocker,blocked) values('${me}','${victim}')`);
    await as("authenticated", `delete from blocks where blocker='${me}'`);
  });
});

test("Every page sends browser protections and hides the original source", async () => {
  const [{ source, headers }] = await config.headers();
  assert.equal(source, "/:path*");
  const sent = new Map(headers.map((h) => [h.key, h.value]));
  assert.match(sent.get("Content-Security-Policy"), /frame-ancestors 'none'/);
  assert.match(sent.get("Content-Security-Policy"), /object-src 'none'/);
  assert.match(sent.get("Strict-Transport-Security"), /max-age=\d{8}/);
  assert.equal(sent.get("X-Content-Type-Options"), "nosniff");
  assert.equal(config.productionBrowserSourceMaps, false);
  assert.equal(config.poweredByHeader, false);
});

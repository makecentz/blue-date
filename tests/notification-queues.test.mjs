import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

test("Both delivery queues respect consent, categories, quiet hours and seen activity", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const rows = async (sql) => (await db.query(sql)).rows;
  const value = async (sql) => Object.values((await rows(sql))[0])[0];
  const partner = "00000000-0000-0000-0000-000000000002";
  await db.exec(`create role authenticated;create role anon;create role service_role bypassrls;
create schema auth;create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;
grant usage on schema auth to authenticated;
create schema storage;create table storage.objects(name text,bucket_id text);create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create function storage.foldername(text) returns text[] language sql as $$select array[$1]$$;
create publication supabase_realtime;`);
  for (const file of fs
    .readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    // These managed services are unavailable in an in-memory PostgreSQL instance.
    await db.exec(
      fs
        .readFileSync("supabase/migrations/" + file, "utf8")
        .replace(/^create extension.*|^select cron.schedule.*/gim, ""),
    );
  }
  await db.exec(`insert into auth.users values(auth.uid(),'one@example.invalid'),('${partner}','two@example.invalid');
insert into profiles(id,display_name,birthdate,gender,interested_in,city,state,status,availability)
select id,'Test','1990-01-01','woman',array['woman'],'Dallas','TX','approved',array['Weekend mornings'] from auth.users;
select blue_date_subscribe_push(auth.uid(),'https://web.push.apple.com/mock',repeat('a',87),repeat('b',22));
update blue_date_push_devices set notified_through=now()-interval '5 minutes';
insert into likes(liker,likee,kind,created_at) values('${partner}',auth.uid(),'like',now()-interval '1 minute');`);
  async function queues(push, digest) {
    assert.equal(await value("select count(*) from blue_date_push_queue()"), push);
    assert.equal(await value("select count(*) from blue_date_digest_queue()"), digest);
  }
  await queues(1, 0);
  await db.exec("set role authenticated");
  await assert.rejects(rows("select * from blue_date_push_queue()"), /permission denied/);
  await assert.rejects(rows("select * from blue_date_digest_queue()"), /permission denied/);
  await assert.rejects(rows("select endpoint from blue_date_push_devices"), /permission denied/);
  await db.exec(`select blue_date_save_alerts('{messages}',false,'22:00','07:00','UTC','daily');
reset role;`);
  await queues(0, 0);
  // Derive periods from the database clock so the test also works near midnight.
  await db.exec(`select blue_date_save_alerts('{likes}',true,
    (now() at time zone 'America/New_York' - interval '1 hour')::time,
    (now() at time zone 'America/New_York' + interval '1 hour')::time,
    'America/New_York','daily');`);
  await queues(0, 0);
  await db.exec(`select blue_date_save_alerts('{likes}',true,
    (now() at time zone 'UTC' + interval '1 hour')::time,
    (now() at time zone 'UTC' + interval '2 hours')::time, 'UTC','daily');`);
  await queues(1, 1);
  await db.exec("update blue_date_alert_settings set last_digest=now()-interval '12 hours'");
  await queues(1, 0);
  await db.exec("update blue_date_alert_settings set last_digest=now()-interval '2 days'");
  await queues(1, 1);
  await db.exec("select blue_date_save_alerts('{likes}',false,'22:00','07:00','UTC','weekly')");
  await queues(1, 0);
  await db.exec("update blue_date_alert_settings set last_digest=now()-interval '8 days'");
  await queues(1, 1);
  await db.exec("select blue_date_save_alerts('{likes}',false,'22:00','07:00','UTC','off')");
  await queues(1, 0);
  await db.exec("select blue_date_save_alerts('{likes}',false,'22:00','07:00','UTC','daily'); select blue_date_mark_seen();");
  await queues(0, 0);

  // Stand in for the three managed services. Execute the actual stored job
  // bodies against a local HTTP stub to confirm Vault resolution and rotation.
  const scheduler = fs.readFileSync("scripts/blue-date-scheduler.sql", "utf8");
  await db.exec(`create schema vault;
    create table vault.decrypted_secrets(name text primary key,decrypted_secret text);
    create schema net;
    create table net.calls(url text,headers jsonb,ms integer);
    create function net.http_get(url text, headers jsonb, timeout_milliseconds integer)
    returns bigint language sql as $$insert into net.calls values ($1,$2,$3) returning 1::bigint$$;
    create schema cron;
    create table cron.job(jobname text primary key, schedule text, command text, username text default current_user);
    create function cron.schedule(text,text,text) returns bigint language sql as $$
      insert into cron.job(jobname,schedule,command) values ($1,$2,$3) on conflict(jobname)
      do update set schedule=excluded.schedule,command=excluded.command returning 1::bigint$$;
    insert into cron.job(jobname,schedule,command) values('store','daily','untouched');`);
  await assert.rejects(db.exec(scheduler), /32\+ character/);
  await db.exec("rollback; insert into vault.decrypted_secrets values('blue_date_beta_cron_secret',repeat('a',32));");
  await db.exec(scheduler);
  await db.exec(scheduler);
  assert.equal(await value("select count(*) from cron.job"), 3);
  assert.equal(await value("select command from cron.job where jobname='store'"), "untouched");
  await db.exec("update vault.decrypted_secrets set decrypted_secret=repeat('b',40)");
  for (const job of await rows("select * from cron.job where jobname like 'blue-date-beta-%'")) {
    assert.equal(job.command.includes("a".repeat(32)), false);
    await db.exec(job.command);
  }
  assert.equal(await value(`select count(*) from net.calls where headers->>'Authorization'='Bearer '||repeat('b',40)
    and ms=55000 and url like 'https://blue-date-git-beta-ecomexperts.vercel.app/api/blue-date-%'`), 2);
});

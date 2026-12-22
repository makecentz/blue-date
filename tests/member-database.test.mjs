import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

test("Blue Date privacy, mutual chat, discovery and coin accounting", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const rows = async (sql) => (await db.query(sql)).rows;
  const value = async (sql) => Object.values((await rows(sql))[0])[0];
  const partner = "00000000-0000-0000-0000-000000000002";
  await db.exec(`create role authenticated;create role anon;create role service_role bypassrls;
create schema auth;create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;
grant usage on schema auth to authenticated;
create schema storage;create table storage.objects(name text,bucket_id text);create table storage.buckets(id text,name text,public boolean);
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
select credit_coins(auth.uid(),4,'plan','test');
insert into likes(liker,likee,kind,note) values('${partner}',auth.uid(),'like','Test note');
insert into profile_views(viewer,viewed) values('${partner}',auth.uid());
set role authenticated;`);
  assert.equal(await value("select count(*) from blue_date_discover(false)"), 1);
  assert.equal(await value("select count(*) from blue_date_discover(true)"), 0);
  assert.equal(
    await value("select liker is null and note is null and display_name is null from get_likers()"),
    true,
  );
  assert.equal(await value("select viewer is null and photo is null from get_viewers()"), true);
  await db.exec(
    `insert into blue_date_favorites values(auth.uid(),'${partner}',now());select like_profile('${partner}','pass');`,
  );
  assert.equal(await value("select count(*) from blue_date_discover(false)"), 0);
  assert.equal(await value("select count(*) from blue_date_discover(true)"), 1);
  assert.equal(await value("select blue_date_has_pass()"), true);
  assert.equal(await value("select rewind()"), partner);
  await assert.rejects(rows("select rewind()"), /NOTHING_TO_UNDO/);
  assert.equal(await value("select coins from profiles where id=auth.uid()"), 3);
  assert.equal(await value("select blue_date_has_pass()"), false);
  await db.exec("select reveal_liker(created_at) from get_likers()");
  assert.equal(await value("select note from get_likers()"), "Test note");
  assert.equal(await value(`select like_profile('${partner}','like')`), true);
  assert.equal(await value("select can_message(id) from matches"), true);
  assert.equal(await value("select count(*) from shared_times()"), 1);
  assert.equal(await value("select coins from profiles where id=auth.uid()"), 2);
  await db.exec(`reset role;insert into blue_date_album_access select id,user_a from matches union all select id,user_b from matches;
select blue_date_hide_contact(auth.uid(),' Two@EXAMPLE.invalid ','Hidden');`);
  assert.equal(await value("select count(*) from blue_date_album_access"), 0);
  assert.equal(await value("select count(*) from blue_date_discover(true)"), 0);
  assert.equal(await value("select can_message(id) from matches"), false);
  assert.equal(await value("select count(*) from shared_times()"), 0);
  await db.exec("delete from blue_date_hidden_contacts where member=auth.uid()");
  assert.equal(await value("select count(*) from blue_date_album_access"), 0);
  assert.equal(await value("select can_message(id) from matches"), true);
  assert.equal(
    await value("select has_function_privilege('anon','public.blue_date_discover(boolean)','execute')"),
    false,
  );
  assert.equal(
    await value("select has_function_privilege('authenticated','public.blue_date_push_queue()','execute')"),
    false,
  );
  assert.equal(
    await value(
      "select count(*) from pg_tables where schemaname='public' and tablename like 'blue_date_%' and not rowsecurity",
    ),
    0,
  );

  await t.test("Duplicate Stripe notifications cannot credit or refund the same coins twice", async () => {
    const balance = () => value("select coins from profiles where id=auth.uid()");
    const initial = await balance();
    const purchase = "select credit_coins(auth.uid(),5,'purchase_coins_5','checkout_test')";
    const refund = "select apply_refund('checkout_test','payment_test',299,299)";
    await db.exec(purchase);
    await db.exec(purchase);
    assert.equal(await balance(), initial + 5);
    await db.exec(refund);
    await db.exec(refund);
    assert.equal(await balance(), initial);
    assert.equal(
      await value(
        "select has_function_privilege('authenticated','public.credit_coins(uuid,int,text,text)','execute')",
      ),
      false,
    );
  });

  await t.test("Trade verification can be reviewed by staff without a dating profile", async () => {
    const reviewer = "00000000-0000-0000-0000-000000000004";
    const applicant = "00000000-0000-0000-0000-000000000003";
    await db.query("insert into auth.users values ($1,'reviewer@example.invalid'),($2,'trade@example.invalid')", [
      reviewer,
      applicant,
    ]);
    await db.exec(
      "create or replace function auth.uid() returns uuid language sql as $$select '" +
        applicant +
        "'::uuid$$; set role authenticated",
    );
    await db.exec(
      "insert into public.profiles (id,display_name,birthdate,gender,city,state,works_trade,trade) values (auth.uid(),'Applicant','1991-01-01','man','Dallas','TX',true,'Electrician')",
    );
    await db.exec(
      "insert into public.trade_verifications(user_id,document_path,doc_type) values (auth.uid(),auth.uid()::text||'/sample.pdf','certification')",
    );
    assert.equal(await value("select status from public.trade_verifications where user_id=auth.uid()"), "pending");
    assert.equal(await value("select status from public.profiles where id=auth.uid()"), "pending");
    await db.exec("reset role");
    await db.query(
      "update public.trade_verifications set reviewed_by=$1,status='approved' where user_id=auth.uid()",
      [reviewer],
    );
    assert.equal(
      await value("select status from public.trade_verifications where user_id=auth.uid()"),
      "approved",
    );
    assert.equal(await value("select status from public.profiles where id=auth.uid()"), "pending");
  });
});

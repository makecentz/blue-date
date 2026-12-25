"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { btn, inputCls } from "@/components/ui";

export function Mfa() {
  const [factor,setFactor] = useState("");
  const [secret,setSecret] = useState("");
  const [error,setError] = useState("");
  async function begin() {
    const mfa = createClient().auth.mfa;
    const {data,error} = await mfa.listFactors();
    if (error) return setError(error.message);
    if (data.totp[0]) return setFactor(data.totp[0].id);
    const setup = await mfa.enroll({factorType:"totp"});
    if (setup.error) return setError(setup.error.message);
    setSecret(setup.data.totp.secret);
    setFactor(setup.data.id);
  }
  async function verify(form: FormData) {
    const {error} = await createClient().auth.mfa.challengeAndVerify({factorId:factor,code:String(form.get("code"))});
    if (error) return setError(error.message);
    window.location.reload();
  }
  return <main className="mx-auto max-w-md space-y-4 p-8">
    <h1 className="text-2xl font-bold">Staff sign-in</h1>
    {!factor ? <button className={btn.primary} onClick={begin}>Continue with authenticator</button> :
      <form action={verify} className="space-y-4">
        {secret && <p>Enter this setup key in your authenticator app <code className="break-all">{secret}</code></p>}
        <input className={inputCls} required name="code" pattern="[0-9]{6}" placeholder="Six-digit code" />
        <button className={btn.primary}>Verify</button>
      </form>}
    <p role="alert">{error}</p>
  </main>;
}

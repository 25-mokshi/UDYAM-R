"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUdyamStore } from "@/components/store-provider";
import { FormError } from "@/components/ui";
import { loginSchema } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const { state, ready, update } = useUdyamStore();
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ready && state.profile) router.replace("/dashboard");
  }, [ready, state.profile, router]);

  function continueToWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = loginSchema.safeParse({
      name: data.get("name"), role: data.get("role"), organization: data.get("organization") || undefined,
    });
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])));
      return;
    }
    update(current => ({ ...current, profile: { name: result.data.name, role: result.data.role, organization: result.data.organization } }));
    router.replace("/dashboard");
  }

  return <main className="login-layout">
    <section className="login-story">
      <Link className="brand login-brand" href="/">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span className="brand-name">udyam<span>.</span><small>work that matters</small></span>
      </Link>
      <div className="login-story-copy"><div className="welcome-eyebrow"><span /> REAL WORK. CLEAR EXPECTATIONS.</div><h1>Skills grow when<br />someone needs them.</h1><p>Start with a real request. Finish with work a named reviewer has seen and responded to.</p></div>
      <div className="login-art" aria-hidden="true"><div className="login-art-sun"/><div className="login-art-page"><i/><i/><i/></div><div className="login-art-leaf"/></div>
      <p className="login-story-footer">A student workspace for campus, community, and local partners.</p>
    </section>
    <section className="login-panel-wrap">
      <div className="login-panel">
        <div className="eyebrow">WELCOME TO UDYAM</div><h2>Sign in to your workspace.</h2><p className="login-intro">Tell us how you’ll use Udyam on this device.</p>
        <form onSubmit={continueToWorkspace} className="login-form">
          <div className="field"><label htmlFor="login-name">Your name<span className="required">*</span></label><input autoFocus id="login-name" name="name" autoComplete="name" placeholder="Name you use for project work" /><FormError>{errors.name}</FormError></div>
          <fieldset className="role-choice"><legend>I’m here as a</legend><label className="role-option"><input type="radio" name="role" value="student" defaultChecked /><span className="role-symbol">↗</span><span><strong>Student</strong><small>Find briefs and build reviewed work.</small></span></label><label className="role-option"><input type="radio" name="role" value="partner" /><span className="role-symbol partner-symbol">＋</span><span><strong>Campus or partner</strong><small>Add real briefs and review outcomes.</small></span></label><FormError>{errors.role}</FormError></fieldset>
          <div className="field"><label htmlFor="login-organization">Organization <span className="optional-label">optional</span></label><input id="login-organization" name="organization" placeholder="College, department, or partner" /><FormError>{errors.organization}</FormError></div>
          <button className="button login-submit" type="submit">Continue to workspace <span>→</span></button>
        </form>
        <div className="login-local-note"><span>◉</span><p>This frontend keeps your profile on this browser. It doesn’t use passwords or create an online account yet.</p></div>
      </div>
      <footer className="login-footer"><span>Built around real work and honest reviews.</span><span>UDYAM · LOCAL WORKSPACE</span></footer>
    </section>
  </main>;
}

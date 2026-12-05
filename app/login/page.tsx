import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { FormError } from "@/components/ui";
import { loginSchema } from "@/lib/validation";

export default function LoginPage() {
  const navigate = useNavigate();
  const { state, ready, update } = useUdyamStore();
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ready && state.profile) navigate("/dashboard", { replace: true });
  }, [ready, state.profile, navigate]);

  function continueToWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = loginSchema.safeParse({
      name: data.get("name"), email: data.get("email") || undefined, role: data.get("role"), organization: data.get("organization") || undefined,
    });
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])));
      return;
    }
    update(current => ({ ...current, profile: { name: result.data.name, email: result.data.email, role: result.data.role, organization: result.data.organization } }));
    navigate("/dashboard", { replace: true });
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
        <div className="eyebrow">WELCOME TO UDYAM</div><h2>Sign in to your workspace.</h2><p className="login-intro">Choose the workspace that fits your role.</p>
        <form onSubmit={continueToWorkspace} className="login-form">
          <div className="field"><label htmlFor="login-name">Your name<span className="required">*</span></label><input autoFocus id="login-name" name="name" autoComplete="name" placeholder="Name you use for project work" /><FormError>{errors.name}</FormError></div>
          <div className="field"><label htmlFor="login-email">Email <span className="optional-label">optional</span></label><input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" /><FormError>{errors.email}</FormError></div>
          <fieldset className="role-choice"><legend>I’m here as a</legend><label className="role-option"><input type="radio" name="role" value="student" defaultChecked /><span className="role-symbol">↗</span><span><strong>Student</strong><small>Find briefs and build reviewed work.</small></span></label><label className="role-option"><input type="radio" name="role" value="partner" /><span className="role-symbol partner-symbol">＋</span><span><strong>Operator / partner</strong><small>Publish briefs, manage applications, and assign work.</small></span></label><label className="role-option"><input type="radio" name="role" value="reviewer" /><span className="role-symbol">✓</span><span><strong>Reviewer</strong><small>Review submitted deliverables and give feedback.</small></span></label><label className="role-option"><input type="radio" name="role" value="admin" /><span className="role-symbol">⌘</span><span><strong>Administrator</strong><small>View platform activity and oversee workflows.</small></span></label><FormError>{errors.role}</FormError></fieldset>
          <div className="field"><label htmlFor="login-organization">Organization <span className="optional-label">optional</span></label><input id="login-organization" name="organization" placeholder="College, department, or partner" /><FormError>{errors.organization}</FormError></div>
          <button className="button login-submit" type="submit">Continue to workspace <span>→</span></button>
        </form>
      </div>
      <footer className="login-footer"><span>Built around real work and honest reviews.</span><span>UDYAM · WORK & LEARNING</span></footer>
    </section>
  </main>;
}

import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "@/components/router-link";
import { useUdyamStore } from "@/components/store-provider";
import { FormError } from "@/components/ui";
import { createLocalAccount, signInLocalAccount } from "@/lib/auth";
import { createAccountSchema, loginSchema } from "@/lib/validation";

type AuthMode = "login" | "signup";

export default function LoginPage() {
  const navigate = useNavigate();
  const { state, ready, update } = useUdyamStore();
  const [mode, setMode] = useState<AuthMode>("login");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && state.profile) navigate("/dashboard", { replace: true });
  }, [ready, state.profile, navigate]);

  function chooseMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrors({});
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setNotice("");
    const form = new FormData(event.currentTarget);
    setBusy(true);

    try {
      if (mode === "login") {
        const result = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
        if (!result.success) {
          setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])));
          return;
        }

        const profile = await signInLocalAccount(result.data.email, result.data.password);
        if (!profile) {
          setNotice("We couldn't find an account with that email and password. Check your details or create an account.");
          return;
        }
        update(current => ({ ...current, profile }));
        navigate("/dashboard", { replace: true });
        return;
      }

      const result = createAccountSchema.safeParse({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        confirmPassword: form.get("confirmPassword"),
        role: form.get("role"),
        organization: form.get("organization") || undefined,
      });
      if (!result.success) {
        setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])));
        return;
      }

      const account = await createLocalAccount(result.data);
      if (!account.profile) {
        setNotice(account.error || "We could not create your account.");
        return;
      }
      update(current => ({ ...current, profile: account.profile! }));
      navigate("/dashboard", { replace: true });
    } catch {
      setNotice("We couldn't complete that request. Check your browser storage and try again.");
    } finally {
      setBusy(false);
    }
  }

  const signingUp = mode === "signup";

  return <main className="login-layout">
    <section className="login-story">
      <Link className="brand login-brand" href="/">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span className="brand-name">udyam<span>.</span><small>work that matters</small></span>
      </Link>
      <div className="login-story-copy"><div className="welcome-eyebrow"><span /> REAL WORK. CLEAR EXPECTATIONS.</div><h1>Skills grow when<br />someone needs them.</h1><p>Start with a real request. Finish with work a named reviewer has seen and responded to.</p></div>
      <div className="login-art" aria-hidden="true"><div className="login-art-sun"/><div className="login-art-page"><i/><i/><i/></div><div className="login-art-leaf"/></div>
      <p className="login-story-footer">A student workspace for campus, community, and local Client Representatives.</p>
    </section>
    <section className="login-panel-wrap">
      <div className="login-panel">
        <div className="eyebrow">WELCOME TO UDYAM</div>
        <h2>{signingUp ? "Create your account." : "Log in to your workspace."}</h2>
        <p className="login-intro">{signingUp ? "Set up your profile to get started." : "Enter the email and password for your account."}</p>

        <div className="login-mode-switch" role="tablist" aria-label="Account access">
          <button type="button" role="tab" id="login-tab" aria-controls="auth-panel" aria-selected={!signingUp} className={`login-mode-button ${!signingUp ? "active" : ""}`} onClick={() => chooseMode("login")}>Log in</button>
          <button type="button" role="tab" id="signup-tab" aria-controls="auth-panel" aria-selected={signingUp} className={`login-mode-button ${signingUp ? "active" : ""}`} onClick={() => chooseMode("signup")}>Create account</button>
        </div>

        <form key={mode} id="auth-panel" role="tabpanel" aria-labelledby={signingUp ? "signup-tab" : "login-tab"} onSubmit={handleSubmit} className="login-form">
          {signingUp && <div className="field"><label htmlFor="signup-name">Your name<span className="required">*</span></label><input autoFocus id="signup-name" name="name" autoComplete="name" placeholder="Name you use for project work" required /><FormError>{errors.name}</FormError></div>}
          <div className="field"><label htmlFor="auth-email">Email<span className="required">*</span></label><input autoFocus={!signingUp} id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /><FormError>{errors.email}</FormError></div>
          {signingUp && <fieldset className="role-choice"><legend>I’m here as a</legend>
            <label className="role-option"><input type="radio" name="role" value="student" defaultChecked /><span className="role-symbol">↗</span><span><strong>Student</strong><small>Find briefs and build reviewed work.</small></span></label>
            <label className="role-option"><input type="radio" name="role" value="partner" /><span className="role-symbol partner-symbol">＋</span><span><strong>Client Representative</strong><small>Publish briefs, manage applications, and assign work.</small></span></label>
            <label className="role-option"><input type="radio" name="role" value="reviewer" /><span className="role-symbol">✓</span><span><strong>Reviewer</strong><small>Decide student applications, assign projects, and review final work.</small></span></label>
            <FormError>{errors.role}</FormError>
          </fieldset>}
          {signingUp && <div className="field"><label htmlFor="signup-organization">Organization <span className="optional-label">optional</span></label><input id="signup-organization" name="organization" autoComplete="organization" placeholder="College, department, or Client Representative" /><FormError>{errors.organization}</FormError></div>}
          <div className="field"><label htmlFor="auth-password">Password<span className="required">*</span></label><input id="auth-password" name="password" type="password" autoComplete={signingUp ? "new-password" : "current-password"} minLength={signingUp ? 8 : 1} required placeholder={signingUp ? "At least 8 characters" : "Your password"} /><FormError>{errors.password}</FormError></div>
          {signingUp && <div className="field"><label htmlFor="signup-confirm-password">Confirm password<span className="required">*</span></label><input id="signup-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required placeholder="Enter your password again" /><FormError>{errors.confirmPassword}</FormError></div>}
          {notice && <p className="form-banner" role="alert">{notice}</p>}
          <button className="button login-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : signingUp ? "Create account" : "Log in"}<span>→</span></button>
        </form>
      </div>
      <footer className="login-footer"><span>Built around real work and honest reviews.</span><span>UDYAM · WORK & LEARNING</span></footer>
    </section>
  </main>;
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/api";
import { saveAuth } from "../lib/auth";

export default function AuthPage({ onAuthChange }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const data = await apiRequest(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(form)
      });
      saveAuth(data);
      onAuthChange();
      setSuccess(`${mode === "login" ? "Logged in" : "Registered"} successfully.`);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="mx-auto mt-10 w-full max-w-md card p-6">
      <h1 className="font-heading text-2xl font-bold">{mode === "login" ? "Login" : "Register"}</h1>
      <p className="mt-1 text-sm text-ink/70">Accounts unlock owner-only links and account-based deletion.</p>
      <form onSubmit={submit} className="mt-5 space-y-3">
        <input
          className="input"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
          minLength={6}
          required
        />
        <button className="btn-primary w-full" type="submit">{mode === "login" ? "Login" : "Create account"}</button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {success && <p className="mt-3 text-sm text-emerald-700">{success}</p>}

      <button
        className="mt-4 text-sm font-semibold text-wave"
        onClick={() => {
          setMode((m) => (m === "login" ? "register" : "login"));
          setError("");
          setSuccess("");
        }}
      >
        {mode === "login" ? "Need an account? Register" : "Already have an account? Login"}
      </button>
    </section>
  );
}

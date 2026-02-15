import { useEffect, useMemo, useState } from "react";
import { apiRequest, getApiBaseUrl } from "../lib/api";
import { isLoggedIn } from "../lib/auth";

const initialForm = {
  mode: "text",
  textContent: "",
  file: null,
  expiresAt: "",
  password: "",
  oneTimeView: false,
  maxViews: "",
  maxDownloads: "",
  ownerOnly: false
};

export default function UploadPage() {
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const canUseOwnerOnly = useMemo(() => isLoggedIn(), []);

  useEffect(() => {
    const saved = localStorage.getItem("linkvault_latest_share");
    if (!saved) return;
    const restoreAndValidate = async () => {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed?.token || !parsed?.shareUrl) return;

        try {
          await apiRequest(`/api/shares/${parsed.token}/meta`);
          setResult(parsed);
        } catch (err) {
          if (err.message === "Invalid link.") {
            localStorage.removeItem("linkvault_latest_share");
            setResult(null);
          } else {
            setResult(parsed);
          }
        }
      } catch {
        localStorage.removeItem("linkvault_latest_share");
      }
    };

    restoreAndValidate();
  }, []);

  useEffect(() => {
    if (result) {
      localStorage.setItem("linkvault_latest_share", JSON.stringify(result));
    } else {
      localStorage.removeItem("linkvault_latest_share");
    }
  }, [result]);

  useEffect(() => {
    const onShareDeleted = (event) => {
      const deletedToken = event?.detail?.token;
      if (deletedToken && result?.token === deletedToken) {
        setResult(null);
      }
    };

    window.addEventListener("linkvault:share-deleted", onShareDeleted);
    return () => window.removeEventListener("linkvault:share-deleted", onShareDeleted);
  }, [result]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const fd = new FormData();
      if (form.mode === "text") {
        fd.append("textContent", form.textContent);
      } else if (form.file) {
        fd.append("file", form.file);
      }

      if (form.expiresAt) fd.append("expiresAt", form.expiresAt);
      if (form.password) fd.append("password", form.password);
      if (form.oneTimeView) fd.append("oneTimeView", "true");
      if (form.maxViews) fd.append("maxViews", form.maxViews);
      if (form.maxDownloads) fd.append("maxDownloads", form.maxDownloads);
      if (form.ownerOnly && canUseOwnerOnly) fd.append("ownerOnly", "true");

      const data = await apiRequest("/api/shares/upload", {
        method: "POST",
        body: fd
      });

      setResult(data.share);
      setForm(initialForm);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text) => {
    await navigator.clipboard.writeText(text);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="card p-6">
        <h1 className="font-heading text-3xl font-bold">Securely Share Text or Files</h1>
        <p className="mt-2 text-ink/75">
          Create private links with expiry, password protection, one-time view, and usage limits.
        </p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, mode: "text", file: null }))}
              className={`${form.mode === "text" ? "btn-primary" : "btn-secondary"}`}
            >
              Share Text
            </button>
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, mode: "file", textContent: "" }))}
              className={`${form.mode === "file" ? "btn-primary" : "btn-secondary"}`}
            >
              Share File
            </button>
          </div>

          {form.mode === "text" ? (
            <textarea
              className="input min-h-40"
              placeholder="Paste your text"
              value={form.textContent}
              onChange={(e) => setForm((prev) => ({ ...prev, textContent: e.target.value }))}
              required
            />
          ) : (
            <input
              className="input"
              type="file"
              onChange={(e) => setForm((prev) => ({ ...prev, file: e.target.files?.[0] || null }))}
              required
            />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">Expiry (optional)</label>
              <input
                className="input"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Password (optional)</label>
              <input
                className="input"
                type="password"
                placeholder="Protect this link"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Max Views</label>
              <input
                className="input"
                type="number"
                min="1"
                value={form.maxViews}
                onChange={(e) => setForm((prev) => ({ ...prev, maxViews: e.target.value }))}
                placeholder="Unlimited"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Max Downloads</label>
              <input
                className="input"
                type="number"
                min="1"
                value={form.maxDownloads}
                onChange={(e) => setForm((prev) => ({ ...prev, maxDownloads: e.target.value }))}
                placeholder="Unlimited"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.oneTimeView}
                onChange={(e) => setForm((prev) => ({ ...prev, oneTimeView: e.target.checked }))}
              />
              One-time view
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.ownerOnly}
                disabled={!canUseOwnerOnly}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerOnly: e.target.checked }))}
              />
              Owner-only access (login required)
            </label>
          </div>

          {!canUseOwnerOnly && (
            <p className="text-xs text-ink/65">Login to enable owner-only access control.</p>
          )}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Secure Link"}
          </button>
        </form>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </section>

      <section className="card p-6">
        <h2 className="font-heading text-xl font-bold">Latest Share</h2>
        {!result ? (
          <p className="mt-3 text-sm text-ink/65">No share created in this session yet.</p>
        ) : (
          <div className="mt-4 space-y-3 text-sm">
            <div>
              <p className="font-semibold">Share URL</p>
              <a className="break-all text-wave" href={result.shareUrl.replace(getApiBaseUrl(), window.location.origin)}>
                {result.shareUrl.replace(getApiBaseUrl(), window.location.origin)}
              </a>
            </div>

            <button className="btn-secondary" onClick={() => copy(result.shareUrl.replace(getApiBaseUrl(), window.location.origin))}>
              Copy Share Link
            </button>

            <div>
              <p className="font-semibold">Delete Token</p>
              <code className="break-all text-xs">{result.deleteToken}</code>
            </div>
            <p className="text-xs text-ink/65">Keep delete token safe. It allows manual deletion without login.</p>
            <p className="text-xs text-ink/65">Expires at: {new Date(result.expiresAt).toLocaleString()}</p>
          </div>
        )}
      </section>
    </div>
  );
}

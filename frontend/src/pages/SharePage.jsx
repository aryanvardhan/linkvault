import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest, getApiBaseUrl } from "../lib/api";

export default function SharePage() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [resolved, setResolved] = useState(null);
  const [status, setStatus] = useState({ loading: false, error: "", message: "" });
  const [deleteToken, setDeleteToken] = useState("");

  const downloadUrl = useMemo(() => {
    if (!resolved || resolved.type !== "file") return "";
    return `${getApiBaseUrl()}${resolved.downloadPath}`;
  }, [resolved]);

  const downloadFile = async () => {
    if (!resolved || resolved.type !== "file" || !downloadUrl) return;

    setStatus({ loading: true, error: "", message: "" });
    try {
      const token = localStorage.getItem("linkvault_token");
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const response = await fetch(downloadUrl, { headers });
      if (!response.ok) {
        let message = "Download failed.";
        try {
          const payload = await response.json();
          message = payload?.message || message;
        } catch {
          // Ignore parse errors for non-JSON responses.
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = resolved.fileName || "download";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      setStatus({ loading: false, error: "", message: "Download started." });
    } catch (err) {
      setStatus({ loading: false, error: err.message, message: "" });
    }
  };

  const resolveShare = async () => {
    setStatus({ loading: true, error: "", message: "" });
    try {
      const data = await apiRequest(`/api/shares/${token}/resolve`, {
        method: "POST",
        body: JSON.stringify({ password: password || undefined })
      });
      setResolved(data);
      setStatus({ loading: false, error: "", message: "Content unlocked." });
    } catch (err) {
      setStatus({ loading: false, error: err.message, message: "" });
      setResolved(null);
    }
  };

  const copyText = async () => {
    if (resolved?.type !== "text") return;
    await navigator.clipboard.writeText(resolved.textContent);
    setStatus((prev) => ({ ...prev, message: "Copied to clipboard." }));
  };

  const manualDelete = async () => {
    setStatus({ loading: true, error: "", message: "" });
    try {
      await apiRequest(`/api/shares/${token}?deleteToken=${encodeURIComponent(deleteToken)}`, {
        method: "DELETE"
      });
      window.dispatchEvent(new CustomEvent("linkvault:share-deleted", { detail: { token } }));
      setResolved(null);
      setStatus({ loading: false, error: "", message: "Share deleted successfully." });
    } catch (err) {
      setStatus({ loading: false, error: err.message, message: "" });
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl card p-6">
      <h1 className="font-heading text-2xl font-bold">Access Secure Share</h1>
      <p className="mt-1 break-all text-sm text-ink/70">Token: {token}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <input
          className="input"
          type="password"
          placeholder="Password if required"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn-primary" onClick={resolveShare} disabled={status.loading}>
          {status.loading ? "Opening..." : "Open Link"}
        </button>
      </div>

      {status.error && <p className="mt-3 text-sm text-red-600">{status.error}</p>}
      {status.message && <p className="mt-3 text-sm text-emerald-700">{status.message}</p>}

      {resolved?.type === "text" && (
        <div className="mt-6 space-y-3 rounded-xl border border-mist bg-white p-4">
          <h2 className="font-heading text-lg font-semibold">Shared Text</h2>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm">
            {resolved.textContent}
          </pre>
          <button className="btn-secondary" onClick={copyText}>Copy Text</button>
        </div>
      )}

      {resolved?.type === "file" && (
        <div className="mt-6 space-y-3 rounded-xl border border-mist bg-white p-4">
          <h2 className="font-heading text-lg font-semibold">Shared File</h2>
          <p className="text-sm">{resolved.fileName}</p>
          <button className="btn-primary inline-block" onClick={downloadFile} disabled={status.loading}>
            {status.loading ? "Downloading..." : "Download File"}
          </button>
        </div>
      )}

      <div className="mt-8 border-t border-mist pt-4">
        <h3 className="font-semibold">Manual Delete</h3>
        <p className="text-xs text-ink/65">Enter delete token received during upload.</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_auto]">
          <input
            className="input"
            placeholder="Delete token"
            value={deleteToken}
            onChange={(e) => setDeleteToken(e.target.value)}
          />
          <button className="btn-secondary" onClick={manualDelete} disabled={!deleteToken || status.loading}>
            Delete Share
          </button>
        </div>
      </div>
    </section>
  );
}

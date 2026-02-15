import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar";
import AuthPage from "./pages/AuthPage";
import UploadPage from "./pages/UploadPage";
import SharePage from "./pages/SharePage";

export default function App() {
  const [authVersion, setAuthVersion] = useState(0);

  return (
    <div className="min-h-screen">
      <NavBar onAuthChange={() => setAuthVersion((v) => v + 1)} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8">
        <Routes>
          <Route path="/" element={<UploadPage key={authVersion} />} />
          <Route path="/auth" element={<AuthPage onAuthChange={() => setAuthVersion((v) => v + 1)} />} />
          <Route path="/share/:token" element={<SharePage key={authVersion} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

import { Link, useNavigate } from "react-router-dom";
import { clearAuth, getCurrentUser, isLoggedIn } from "../lib/auth";

export default function NavBar({ onAuthChange }) {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const logout = () => {
    clearAuth();
    onAuthChange();
    navigate("/");
  };

  return (
    <header className="border-b border-white/70 bg-white/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="font-heading text-xl font-bold text-ink">LinkVault</Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link to="/" className="btn-secondary">Create Share</Link>
          {isLoggedIn() ? (
            <>
              <span className="hidden sm:inline text-ink/80">{user?.email}</span>
              <button onClick={logout} className="btn-primary">Logout</button>
            </>
          ) : (
            <Link to="/auth" className="btn-primary">Login / Register</Link>
          )}
        </nav>
      </div>
    </header>
  );
}

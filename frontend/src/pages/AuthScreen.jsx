import { useState } from "react";
import { ArrowRight, Lock, Mail, Ticket, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export function AuthScreen() {
  const { login, registerAndLogin } = useAuth();
  const [authMode, setAuthMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegisterMode = authMode === "register";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      if (isRegisterMode) {
        await registerAndLogin(fullName, email, password);
      } else {
        await login(email, password);
      }
    } catch (error) {
      setErrorMessage(error.message || "Authentication failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md liquid-glass-surface rounded-3xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
            <Ticket className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              {isRegisterMode ? "Create your account" : "Welcome to EventPass"}
            </h1>
            <p className="text-xs text-zinc-400">
              {isRegisterMode
                ? "Register once to browse events and reserve seats."
                : "Sign in to explore upcoming events and manage bookings."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-black/30 p-1 mb-6 border border-white/5">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setErrorMessage("");
            }}
            className={
              !isRegisterMode
                ? "rounded-xl bg-white/15 py-2 text-xs font-semibold text-white transition"
                : "rounded-xl py-2 text-xs font-medium text-zinc-400 hover:text-white transition"
            }
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("register");
              setErrorMessage("");
            }}
            className={
              isRegisterMode
                ? "rounded-xl bg-white/15 py-2 text-xs font-semibold text-white transition"
                : "rounded-xl py-2 text-xs font-medium text-zinc-400 hover:text-white transition"
            }
          >
            Create Account
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegisterMode ? (
            <div>
              <label
                htmlFor="full-name-input"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                <input
                  id="full-name-input"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="email-input"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                id="email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password-input"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                id="password-input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60 transition"
          >
            <span>
              {isSubmitting
                ? "Please wait..."
                : isRegisterMode
                  ? "Create Account & Continue"
                  : "Sign In"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </main>
  );
}

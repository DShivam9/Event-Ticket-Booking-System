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
      setErrorMessage(
        error.message || "Authentication failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md liquid-glass-surface rounded-[28px] p-7">
        <div className="flex items-center gap-3.5 mb-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] border border-white/10 text-[#f5f2eb]">
            <Ticket className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              {isRegisterMode ? "Create your account" : "Welcome to EventPass"}
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isRegisterMode
                ? "Register once to browse events and reserve seats."
                : "Sign in to explore upcoming events and manage bookings."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-black/35 p-1.5 mb-6 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setErrorMessage("");
            }}
            className={
              !isRegisterMode
                ? "rounded-xl bg-white/15 min-h-[40px] text-xs font-semibold text-white transition-[background-color,color] duration-150"
                : "rounded-xl min-h-[40px] text-xs font-medium text-zinc-400 hover:text-white transition-[background-color,color] duration-150"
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
                ? "rounded-xl bg-white/15 min-h-[40px] text-xs font-semibold text-white transition-[background-color,color] duration-150"
                : "rounded-xl min-h-[40px] text-xs font-medium text-zinc-400 hover:text-white transition-[background-color,color] duration-150"
            }
          >
            Create Account
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-xs text-rose-200"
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
                <User
                  className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500"
                  strokeWidth={1.75}
                />
                <input
                  id="full-name-input"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="glass-input w-full rounded-xl pl-10 pr-4 py-2.5 min-h-[44px] text-sm"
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
              <Mail
                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500"
                strokeWidth={1.75}
              />
              <input
                id="email-input"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-black/45 pl-10 pr-4 py-2.5 min-h-[44px] text-sm text-white placeholder-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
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
              <Lock
                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500"
                strokeWidth={1.75}
              />
              <input
                id="password-input"
                type="password"
                autoComplete={
                  isRegisterMode ? "new-password" : "current-password"
                }
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-white/10 bg-black/45 pl-10 pr-4 py-2.5 min-h-[44px] text-sm text-white placeholder-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="cta-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl min-h-[44px] px-4 py-2.5 text-sm font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
          >
            <span>
              {isSubmitting
                ? "Please wait..."
                : isRegisterMode
                  ? "Create Account & Continue"
                  : "Sign In"}
            </span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </form>
      </div>
    </main>
  );
}

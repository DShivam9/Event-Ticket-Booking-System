import { CalendarDays, LogOut, ShieldCheck, Ticket } from "lucide-react";

export function NavigationHeader({
  activeTab,
  onSelectTab,
  currentUser,
  isAdmin,
  onLogout,
}) {
  const navButtonClass = (tabName) => {
    const isSelected = activeTab === tabName;
    return isSelected
      ? "inline-flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2 text-sm font-medium text-white border border-white/20 transition"
      : "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition";
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-obsidian/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              EventPass
            </p>
            <p className="text-xs text-zinc-400">
              Instant Seat Reservation
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1.5" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => onSelectTab("events")}
            className={navButtonClass("events")}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Events</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("bookings")}
            className={navButtonClass("bookings")}
          >
            <Ticket className="h-4 w-4" />
            <span>My Bookings</span>
          </button>

          {isAdmin ? (
            <button
              type="button"
              onClick={() => onSelectTab("admin")}
              className={navButtonClass("admin")}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </button>
          ) : null}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium text-zinc-200">
              {currentUser ? currentUser.full_name : ""}
            </p>
            <p className="text-[11px] uppercase tracking-wider text-emerald-400">
              {isAdmin ? "Admin" : "Member"}
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

import { useState } from "react";
import {
  CalendarDays,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Ticket,
} from "lucide-react";

export function FloatingSideRail({
  activeTab,
  onSelectTab,
  currentUser,
  isAdmin,
  onLogout,
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const navItems = [
    { id: "events", label: "Events", icon: CalendarDays },
    { id: "bookings", label: "My Bookings", icon: Ticket },
    ...(isAdmin ? [{ id: "admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  const getNavButtonClass = (tabId) => {
    const isActive = activeTab === tabId;
    const base =
      "group relative flex items-center gap-3 rounded-2xl min-h-[44px] px-3 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50";
    if (isActive) {
      return `${base} bg-[#f5f2eb] text-zinc-950 font-semibold shadow-sm`;
    }
    return `${base} text-zinc-300 hover:bg-white/[0.08] hover:text-white font-medium`;
  };

  return (
    <>
      {/* Desktop expandable floating left pill */}
      <aside
        aria-label="Primary navigation"
        className={`hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 z-30 flex-col justify-between liquid-glass-pill rounded-[28px] p-2.5 transition-[width] duration-200 ease-[var(--ease-drawer)] ${
          isExpanded ? "w-[224px]" : "w-[66px]"
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1 py-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] border border-white/10 text-[#f5f2eb]">
                <Ticket className="h-5 w-5" strokeWidth={1.75} />
              </div>
              {isExpanded ? (
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold tracking-tight text-white">
                    EventPass
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    Seat Booking
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={isExpanded}
            className="w-full flex items-center gap-3 rounded-2xl min-h-[44px] px-3 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
          >
            {isExpanded ? (
              <PanelLeftClose className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            ) : (
              <PanelLeftOpen className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            )}
            {isExpanded ? (
              <span className="truncate text-xs font-medium">Collapse</span>
            ) : null}
          </button>

          <div className="h-px bg-white/10 mx-1 my-1" />

          <nav className="space-y-1.5" aria-label="Main navigation">
            {navItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full ${getNavButtonClass(item.id)}`}
                >
                  <IconComponent className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                  {isExpanded ? (
                    <span className="truncate text-sm">{item.label}</span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
          {isExpanded && currentUser ? (
            <div className="px-3 py-1">
              <p className="truncate text-xs font-medium text-white">
                {currentUser.full_name}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-amber-200/80">
                {isAdmin ? "Admin" : "Member"}
              </p>
            </div>
          ) : null}

          <button
            type="button"
            aria-label="Sign Out"
            onClick={onLogout}
            className="w-full flex items-center gap-3 rounded-2xl min-h-[44px] px-3 text-zinc-400 hover:bg-rose-950/40 hover:text-rose-200 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
          >
            <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            {isExpanded ? (
              <span className="truncate text-xs font-medium">Sign Out</span>
            ) : null}
          </button>
        </div>
      </aside>

      {/* Mobile bottom floating pill */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 liquid-glass-pill rounded-full px-3 py-2"
      >
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full min-h-[40px] px-3.5 text-xs transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
                isActive
                  ? "bg-[#f5f2eb] text-zinc-950 font-semibold"
                  : "text-zinc-300 hover:bg-white/[0.08]"
              }`}
            >
              <IconComponent className="h-4 w-4" strokeWidth={1.75} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-label="Sign Out"
          onClick={onLogout}
          className="inline-flex items-center justify-center rounded-full min-h-[40px] min-w-[40px] text-zinc-300 hover:bg-rose-950/40 hover:text-rose-200 transition-[background-color,color,transform] duration-150 active:scale-[0.97]"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </nav>
    </>
  );
}

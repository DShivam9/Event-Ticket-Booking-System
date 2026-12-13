import { Suspense, lazy, useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { ConfirmActionModal } from "./components/ConfirmActionModal.jsx";
import { FloatingSideRail } from "./components/FloatingSideRail.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { AuthScreen } from "./pages/AuthScreen.jsx";
import { EventsDashboard } from "./pages/EventsDashboard.jsx";
import { MyBookingsPage } from "./pages/MyBookingsPage.jsx";

const LiquidGlassBackdrop = lazy(() =>
  import("./components/LiquidGlassBackdrop.jsx")
);
const AdminEventPanel = lazy(() => import("./pages/AdminEventPanel.jsx"));

function MainApplicationShell() {
  const { isAuthenticated, isAdmin, currentUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("events");
  const [statusBanner, setStatusBanner] = useState("");
  const [isSignOutDialogOpen, setIsSignOutDialogOpen] = useState(false);

  useEffect(() => {
    if (!statusBanner) {
      return undefined;
    }
    const timerId = window.setTimeout(() => {
      setStatusBanner("");
    }, 4500);
    return () => window.clearTimeout(timerId);
  }, [statusBanner]);

  const showStatusBanner = (message) => {
    setStatusBanner(message);
  };

  if (!isAuthenticated) {
    return (
      <>
        <Suspense fallback={null}>
          <LiquidGlassBackdrop />
        </Suspense>
        <AuthScreen />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Suspense fallback={null}>
        <LiquidGlassBackdrop />
      </Suspense>

      <FloatingSideRail
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        isAdmin={isAdmin}
        onLogout={() => setIsSignOutDialogOpen(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-24 md:pl-28 md:pr-8 md:pb-12">
        <div key={activeTab} className="view-enter">
          {activeTab === "events" ? (
            <EventsDashboard
              currentUser={currentUser}
              onNavigateToBookings={() => setActiveTab("bookings")}
              onBookingSuccess={(tickets) =>
                showStatusBanner(
                  `Booked ${tickets} ${tickets === 1 ? "ticket" : "tickets"}. View anytime in My Bookings.`
                )
              }
            />
          ) : null}

          {activeTab === "bookings" ? (
            <MyBookingsPage
              onNavigateToEvents={() => setActiveTab("events")}
              onActionMessage={showStatusBanner}
            />
          ) : null}

          {activeTab === "admin" && isAdmin ? (
            <Suspense
              fallback={
                <div className="liquid-glass-surface h-48 rounded-3xl animate-pulse" />
              }
            >
              <AdminEventPanel onActionMessage={showStatusBanner} />
            </Suspense>
          ) : null}
        </div>
      </main>

      {statusBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-enter fixed bottom-20 right-4 left-4 md:left-auto md:bottom-6 md:right-6 z-50 max-w-sm liquid-glass-modal rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#f5f2eb]"
              strokeWidth={2}
            />
            <span className="text-xs font-medium text-white">
              {statusBanner}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner("")}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-zinc-300 hover:bg-white/10 hover:text-white transition-[background-color,color] duration-150"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      ) : null}

      <ConfirmActionModal
        isOpen={isSignOutDialogOpen}
        title="Sign out of EventPass?"
        description="You will need to sign in again to reserve seats or view your bookings."
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
        tone="danger"
        onCancel={() => setIsSignOutDialogOpen(false)}
        onConfirm={() => {
          setIsSignOutDialogOpen(false);
          setActiveTab("events");
          logout();
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <MainApplicationShell />
    </AuthProvider>
  );
}

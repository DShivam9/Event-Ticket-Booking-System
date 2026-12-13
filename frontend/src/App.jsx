import { Suspense, lazy, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { NavigationHeader } from "./components/NavigationHeader.jsx";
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

  const showStatusBanner = (message) => {
    setStatusBanner(message);
    window.setTimeout(() => {
      setStatusBanner("");
    }, 4500);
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

      <NavigationHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        isAdmin={isAdmin}
        onLogout={() => {
          setActiveTab("events");
          logout();
        }}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {statusBanner ? (
          <div
            role="status"
            className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        ) : null}

        {activeTab === "events" ? (
          <EventsDashboard
            onBookingSuccess={(tickets) =>
              showStatusBanner(
                `Booked ${tickets} ${tickets === 1 ? "ticket" : "tickets"}. View it anytime in My Bookings.`
              )
            }
          />
        ) : null}

        {activeTab === "bookings" ? (
          <MyBookingsPage onActionMessage={showStatusBanner} />
        ) : null}

        {activeTab === "admin" && isAdmin ? (
          <Suspense
            fallback={
              <div className="liquid-glass-surface h-48 rounded-2xl animate-pulse" />
            }
          >
            <AdminEventPanel onActionMessage={showStatusBanner} />
          </Suspense>
        ) : null}
      </main>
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

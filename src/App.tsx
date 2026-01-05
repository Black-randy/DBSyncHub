import { useEffect, useState } from "react";
import "./App.css";
import { Toaster } from "./components/ui/sonner";
import { SidebarProvider } from "./components/ui/sidebar";
import { AppSidebar } from "./components/app-sidebar";
import Dashboard from "./pages/Dashboard";
import SettingsPage from "./pages/Settings";

function App() {
  const [currentPage, setCurrentPage] = useState<"dashboard" | "settings">("dashboard");

  // Handle navigation from sidebar
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1); // Remove the '#'
      if (hash === "dashboard" || hash === "settings") {
        setCurrentPage(hash);
      }
    };

    // Set initial page
    handleHashChange();

    // Listen for hash changes
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case "settings":
        return <SettingsPage />;
      case "dashboard":
      default:
        return <Dashboard />;
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="flex flex-1 flex-col">
        {renderPage()}
      </main>
      <Toaster />
    </SidebarProvider>
  );
}

export default App;

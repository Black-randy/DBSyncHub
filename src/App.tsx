import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate } from "react-router-dom";
import "./App.css";
import { Toaster } from "./components/ui/sonner";
import { SidebarProvider } from "./components/ui/sidebar";
import { AppSidebar } from "./components/app-sidebar";
import Dashboard from "./pages/Dashboard";
import SettingsPage from "./pages/Settings";
import BackupsPage from "./pages/Backups";
import AboutPage from "./pages/About";
import { TitleBar } from "./components/TitleBar";

function AppContent() {
  const navigate = useNavigate();

  // Handle navigation from sidebar
  useEffect(() => {
    // Listen for navigation events from Tauri
    const handleNavigation = (event: any) => {
      if (event.payload && event.payload.path) {
        navigate(event.payload.path);
      }
    };

    // You can add Tauri event listeners here if needed
    // For now, we'll use React Router's programmatic navigation

    return () => {
      // Cleanup if needed
    };
  }, [navigate]);

  return (
    <div className="w-full bg-background text-foreground">
      <TitleBar />
      <div className="flex pt-10">
        <AppSidebar />
        <main className="flex flex-1 flex-col">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/backups" element={<BackupsPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
        </main>
      </div>
      <Toaster />
    </div>
  );
}

function App() {
  return (
    <SidebarProvider>
      <Router>
        <AppContent />
      </Router>
    </SidebarProvider>
  );
}

export default App;

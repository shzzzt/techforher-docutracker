import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import Sidebar from "./Sidebar";

export default function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const syncSidebarDefault = () => {
      setIsSidebarOpen(media.matches);
    };

    syncSidebarDefault();

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", syncSidebarDefault);
      return () => media.removeEventListener("change", syncSidebarDefault);
    }

    media.addListener(syncSidebarDefault);
    return () => media.removeListener(syncSidebarDefault);
  }, []);

  const handleNavigate = () => {
    if (window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {!isSidebarOpen && (
        <button
          type="button"
          aria-label="Open sidebar"
          onClick={() => setIsSidebarOpen(true)}
          className="fixed top-4 left-4 z-50 h-8 w-8 rounded-md border bg-card shadow-sm flex items-center justify-center"
        >
          <Menu className="w-4 h-4" />
        </button>
      )}

      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 transition-transform duration-300",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Sidebar
          onNavigate={handleNavigate}
          className="h-full"
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen((prev) => !prev)}
        />
      </div>

      <main
        className={cn(
          "min-h-screen transition-all duration-300",
          isSidebarOpen ? "lg:pl-64" : "lg:pl-0"
        )}
      >
        <div className="w-full max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
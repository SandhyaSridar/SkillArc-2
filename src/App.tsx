import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import SkillLab from "./pages/SkillLab";
import CareerCompass from "./pages/CareerCompass";
import Portfolio from "./pages/Portfolio";
import University from "./pages/University";
import Settings from "./pages/Settings";
import RoleSkillsPortal from "./pages/RoleSkillsPortal";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/lab" element={<SkillLab />} />
          <Route path="/compass" element={<CareerCompass />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/university" element={<University />} />
          <Route path="/role-skills" element={<RoleSkillsPortal />} />
          <Route path="/settings" element={<Settings />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import AppLayout from "@/components/AppLayout";
import Auth from "@/pages/Auth";
import ResetPassword from "@/pages/ResetPassword";
import Index from "@/pages/Index";
import Training from "@/pages/Training";
import TrainingImport from "@/pages/TrainingImport";
import TrainingDetail from "@/pages/TrainingDetail";
import TrainingProgress from "@/pages/TrainingProgress";
import BodyData from "@/pages/BodyData";
import LabResults from "@/pages/LabResults";
import LabResultNew from "@/pages/LabResultNew";
import LabResultDetail from "@/pages/LabResultDetail";
import Profile from "@/pages/Profile";
import Coach from "@/pages/Coach";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/training" element={<Training />} />
              <Route path="/training/import" element={<TrainingImport />} />
              <Route path="/training/progress" element={<TrainingProgress />} />
              <Route path="/training/:id" element={<TrainingDetail />} />
              <Route path="/body" element={<BodyData />} />
              <Route path="/lab" element={<LabResults />} />
              <Route path="/lab/new" element={<LabResultNew />} />
              <Route path="/lab/:id" element={<LabResultDetail />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/coach" element={<Coach />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

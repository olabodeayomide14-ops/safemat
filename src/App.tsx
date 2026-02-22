import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SessionTimeoutWarning } from "@/components/SessionTimeoutWarning";

import LandingPage from "./pages/LandingPage";
import AboutPage from "./pages/AboutPage";
import PartnerPage from "./pages/PartnerPage";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import PatientDashboard from "./pages/PatientDashboard";
import HospitalDashboard from "./pages/HospitalDashboard";
import ClinicianDashboard from "./pages/ClinicianDashboard";
import OperatorDashboard from "./pages/OperatorDashboard";
import NotFound from "./pages/NotFound";
import ResetPassword from "./pages/ResetPassword";

const queryClient = new QueryClient();

function AppRoutes() {
  const { user, loading, userRole } = useAuth();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user || userRole !== "patient") {
      setOnboardingDone(null);
      return;
    }
    supabase
      .from("patients")
      .select("onboarding_completed")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        setOnboardingDone(data?.onboarding_completed ?? false);
      });
  }, [user, userRole]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full gradient-maternal animate-pulse-gentle" />
      </div>
    );
  }

  // Public routes (no user logged in)
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/partner" element={<PartnerPage />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Operator
  if (userRole === "operator") {
    return (
      <Routes>
        <Route path="/operator" element={<OperatorDashboard />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/operator" replace />} />
      </Routes>
    );
  }

  // Hospital admins
  if (userRole === "hospital_primary_admin" || userRole === "hospital_secondary_admin") {
    return (
      <Routes>
        <Route path="/admin" element={<HospitalDashboard />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    );
  }

  // Clinician
  if (userRole === "clinician") {
    return (
      <Routes>
        <Route path="/clinician" element={<ClinicianDashboard />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/clinician" replace />} />
      </Routes>
    );
  }

  // Patient flow - wait for onboarding status to load
  if (userRole === "patient" && onboardingDone === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full gradient-maternal animate-pulse-gentle" />
      </div>
    );
  }

  if (userRole === "patient" && onboardingDone === false) {
    return (
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  }

  // No role yet — show loading and retry (do NOT default to onboarding)
  if (!userRole) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-12 h-12 rounded-full gradient-maternal animate-pulse mb-4" />
        <p className="text-sm text-muted-foreground">Setting up your account...</p>
        <p className="text-xs text-muted-foreground mt-1">This may take a moment.</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/dashboard" element={<PatientDashboard />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SessionTimeoutWarning />
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

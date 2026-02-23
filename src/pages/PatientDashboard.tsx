import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/patient/BottomNav";
import { PatientTopBar } from "@/components/patient/PatientTopBar";
import { DashboardHome } from "@/components/patient/DashboardHome";
import { CheckInPage } from "@/components/patient/CheckInPage";
import { CommunityPage } from "@/components/patient/CommunityPage";
import { AskAIPage } from "@/components/patient/AskAIPage";
import { EducationPage } from "@/components/patient/EducationPage";
import { ProfilePage } from "@/components/patient/ProfilePage";
import { PatientChat } from "@/components/patient/PatientChat";
import { VitalsPage } from "@/components/patient/VitalsPage";
import { AppointmentsPage } from "@/components/patient/AppointmentsPage";
import { RewardsPage } from "@/components/patient/RewardsPage";
import { SubscriptionPage } from "@/components/patient/SubscriptionPage";
import { MedicationPage } from "@/components/patient/MedicationPage";
import { motion, AnimatePresence } from "framer-motion";

export interface PatientData {
  id: string;
  due_date: string | null;
  risk_level: string;
  last_period_date: string | null;
  blood_type: string | null;
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("home");
  const [patient, setPatient] = useState<PatientData | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("patients")
      .select("*")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data) setPatient(data as PatientData);
      });
  }, [user]);

  // Scroll reset on tab change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const weeksPregnant = patient?.due_date
    ? Math.max(0, 40 - Math.ceil((new Date(patient.due_date).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)))
    : null;

  // Screens that have their own header (don't show shared top bar)
  const screensWithOwnHeader = ["home"];

  // Render the active screen content
  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <DashboardHome patient={patient} weeksPregnant={weeksPregnant} onNavigate={setActiveTab} />;
      case "checkin":
        return <CheckInPage patient={patient} />;
      case "vitals":
        return <VitalsPage patient={patient} />;
      case "community":
        return <CommunityPage />;
      case "learn":
        return <EducationPage patient={patient} weeksPregnant={weeksPregnant} />;
      case "ai":
        return <AskAIPage />;
      case "meds":
      case "medication":
        return <MedicationPage patient={patient} />;
      case "chat":
        return <PatientChat patient={patient} />;
      case "profile":
        return <ProfilePage patient={patient} />;
      case "appointments":
        return <AppointmentsPage patient={patient} />;
      case "rewards":
        return <RewardsPage patient={patient} />;
      case "subscription":
        return <SubscriptionPage patient={patient} />;
      default:
        return <DashboardHome patient={patient} weeksPregnant={weeksPregnant} onNavigate={setActiveTab} />;
    }
  };

  return (
    <div ref={scrollRef} className="min-h-screen bg-background patient-safe-bottom">
      {!screensWithOwnHeader.includes(activeTab) && (
        <PatientTopBar patient={patient} weeksPregnant={weeksPregnant} onNavigate={setActiveTab} />
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}

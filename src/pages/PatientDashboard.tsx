import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/patient/BottomNav";
import { PatientTopBar } from "@/components/patient/PatientTopBar";
import { DashboardHome } from "@/components/patient/DashboardHome";
import { CheckInPage } from "@/components/patient/CheckInPage";
import { CommunityPage } from "@/components/patient/CommunityPage";
import { AskAIPage } from "@/components/patient/AskAIPage";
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

  // Screens that should NOT show the shared top bar (they have their own headers)
  const screensWithOwnHeader = ["home"];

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
          {activeTab === "home" && (
            <DashboardHome patient={patient} weeksPregnant={weeksPregnant} onNavigate={setActiveTab} />
          )}
          {activeTab === "checkin" && <CheckInPage patient={patient} />}
          {activeTab === "vitals" && <VitalsPage patient={patient} />}
          {activeTab === "chat" && <PatientChat patient={patient} />}
          {activeTab === "community" && <CommunityPage />}
          {activeTab === "ai" && <AskAIPage />}
          {activeTab === "profile" && <ProfilePage patient={patient} />}
          {activeTab === "appointments" && <AppointmentsPage patient={patient} />}
          {activeTab === "rewards" && <RewardsPage patient={patient} />}
          {activeTab === "subscription" && <SubscriptionPage patient={patient} />}
          {activeTab === "medication" && <MedicationPage patient={patient} />}
        </motion.div>
      </AnimatePresence>
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}

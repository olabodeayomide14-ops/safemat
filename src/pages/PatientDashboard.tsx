import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/patient/BottomNav";
import { DashboardHome } from "@/components/patient/DashboardHome";
import { CheckInPage } from "@/components/patient/CheckInPage";
import { CommunityPage } from "@/components/patient/CommunityPage";
import { AskAIPage } from "@/components/patient/AskAIPage";
import { ProfilePage } from "@/components/patient/ProfilePage";
import { PatientChat } from "@/components/patient/PatientChat";
import { VitalsPage } from "@/components/patient/VitalsPage";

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

  const weeksPregnant = patient?.due_date
    ? Math.max(0, 40 - Math.ceil((new Date(patient.due_date).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)))
    : null;

  return (
    <div className="min-h-screen bg-background pb-20">
      {activeTab === "home" && (
        <DashboardHome patient={patient} weeksPregnant={weeksPregnant} onNavigate={setActiveTab} />
      )}
      {activeTab === "checkin" && <CheckInPage patient={patient} />}
      {activeTab === "vitals" && <VitalsPage patient={patient} />}
      {activeTab === "chat" && <PatientChat patient={patient} />}
      {activeTab === "community" && <CommunityPage />}
      {activeTab === "ai" && <AskAIPage />}
      {activeTab === "profile" && <ProfilePage patient={patient} />}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}

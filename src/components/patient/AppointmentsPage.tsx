import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar, Clock, MapPin, Plus, ChevronRight, Edit2, Trash2, Check
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface Appointment {
  id: string;
  title: string;
  appointment_date: string;
  location: string | null;
  notes: string | null;
  status: string;
  auto_scheduled: boolean;
}

interface AppointmentsPageProps {
  patient: PatientData | null;
}

export function AppointmentsPage({ patient }: AppointmentsPageProps) {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("Check-up");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (patient && user) {
      fetchAppointments();
      checkAutoSchedule();
    }
  }, [patient, user]);

  const fetchAppointments = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("appointments")
      .select("*")
      .eq("user_id", user.id)
      .order("appointment_date", { ascending: true });
    setAppointments((data as Appointment[]) || []);
    setLoading(false);
  };

  // Auto-schedule next appointment if none upcoming
  const checkAutoSchedule = async () => {
    if (!user || !patient) return;
    const { data: upcoming } = await supabase
      .from("appointments")
      .select("id")
      .eq("user_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .limit(1);

    if (upcoming && upcoming.length > 0) return; // already has upcoming

    // Calculate weeks based on due date
    const weeksPregnant = patient.due_date
      ? Math.max(0, 40 - Math.ceil((new Date(patient.due_date).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)))
      : null;

    if (!weeksPregnant) return;

    // Determine interval: 4 weeks (< 28w), 2 weeks (28-36w), 1 week (> 36w)
    const intervalWeeks = weeksPregnant < 28 ? 4 : weeksPregnant <= 36 ? 2 : 1;
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + intervalWeeks * 7);
    nextDate.setHours(9, 0, 0, 0);

    await supabase.from("appointments").insert({
      patient_id: patient.id,
      user_id: user.id,
      title: "Check-up",
      appointment_date: nextDate.toISOString(),
      auto_scheduled: true,
    });

    fetchAppointments();
  };

  const saveAppointment = async () => {
    if (!user || !patient || !date) return;
    setSaving(true);
    const appointmentDate = new Date(`${date}T${time}`).toISOString();

    if (editingId) {
      await supabase.from("appointments").update({
        title, appointment_date: appointmentDate, location: location || null, notes: notes || null,
      }).eq("id", editingId);
      toast({ title: "Appointment updated" });
    } else {
      await supabase.from("appointments").insert({
        patient_id: patient.id, user_id: user.id, title,
        appointment_date: appointmentDate, location: location || null, notes: notes || null,
      });
      toast({ title: "Appointment added" });
    }
    resetForm();
    fetchAppointments();
    setSaving(false);
  };

  const deleteAppointment = async (id: string) => {
    await supabase.from("appointments").delete().eq("id", id);
    setAppointments(prev => prev.filter(a => a.id !== id));
    toast({ title: "Appointment removed" });
  };

  const editAppointment = (apt: Appointment) => {
    const d = new Date(apt.appointment_date);
    setTitle(apt.title);
    setDate(d.toISOString().split("T")[0]);
    setTime(d.toTimeString().slice(0, 5));
    setLocation(apt.location || "");
    setNotes(apt.notes || "");
    setEditingId(apt.id);
    setShowAdd(true);
  };

  const resetForm = () => {
    setTitle("Check-up"); setDate(""); setTime("09:00");
    setLocation(""); setNotes(""); setEditingId(null); setShowAdd(false);
  };

  const upcoming = appointments.filter(a => new Date(a.appointment_date) >= new Date());
  const past = appointments.filter(a => new Date(a.appointment_date) < new Date());

  return (
    <div className="patient-container patient-safe-bottom">
      <div className="sticky top-0 z-40 patient-topbar">
        <div className="patient-container-inner flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/12 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="patient-heading text-foreground">Appointments</h2>
              <p className="patient-meta text-muted-foreground">Manage your visits</p>
            </div>
          </div>
          <Button onClick={() => setShowAdd(true)} size="sm" className="gradient-maternal text-primary-foreground rounded-full h-9 px-4 text-xs">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add
          </Button>
        </div>
      </div>

      <div className="patient-content space-y-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 rounded-full gradient-maternal animate-pulse" />
          </div>
        ) : (
          <>
            {upcoming.length === 0 && past.length === 0 && (
              <div className="text-center py-16">
                <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-semibold text-foreground">No appointments yet</p>
                <p className="text-xs text-muted-foreground mt-1">Tap "Add" to schedule your next visit</p>
              </div>
            )}

            {upcoming.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Upcoming</p>
                <div className="space-y-3">
                  {upcoming.map(apt => (
                    <AppointmentCard key={apt.id} apt={apt} onEdit={editAppointment} onDelete={deleteAppointment} />
                  ))}
                </div>
              </div>
            )}

            {past.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Past Visits</p>
                <div className="space-y-2">
                  {past.map(apt => (
                    <div key={apt.id} className="bg-card/60 rounded-xl border border-border p-3.5 opacity-70">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-foreground">{apt.title}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(apt.appointment_date).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}
                        </p>
                      </div>
                      {apt.location && (
                        <p className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
                          <MapPin className="h-2.5 w-2.5" /> {apt.location}
                        </p>
                      )}
                      {apt.notes && (
                        <p className="text-[10px] text-muted-foreground italic">{apt.notes}</p>
                      )}
                      {apt.auto_scheduled && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium mt-1 inline-block">Auto-scheduled</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={v => { if (!v) resetForm(); }}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">{editingId ? "Edit Appointment" : "New Appointment"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Appointment title" />
            <div className="grid grid-cols-2 gap-2">
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
              <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
            </div>
            <Input value={location} onChange={e => setLocation(e.target.value)} placeholder="Location (optional)" />
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (optional)" rows={2} />
            <Button onClick={saveAppointment} disabled={!date || saving} className="w-full gradient-maternal text-primary-foreground rounded-xl">
              {saving ? "Saving..." : editingId ? "Update" : "Add Appointment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AppointmentCard({ apt, onEdit, onDelete }: { apt: Appointment; onEdit: (a: Appointment) => void; onDelete: (id: string) => void }) {
  const d = new Date(apt.appointment_date);
  const isToday = d.toDateString() === new Date().toDateString();
  const isTomorrow = d.toDateString() === new Date(Date.now() + 86400000).toDateString();
  const dayLabel = isToday ? "Today" : isTomorrow ? "Tomorrow" : d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className={`bg-card rounded-2xl border p-4 ${isToday ? "border-primary/30 shadow-maternal" : "border-border"}`}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-sm font-semibold text-foreground">{apt.title}</p>
          <div className="flex items-center gap-3 mt-1">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" /> {dayLabel}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" /> {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={() => onEdit(apt)} className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center hover:bg-muted">
            <Edit2 className="h-3 w-3 text-muted-foreground" />
          </button>
          <button onClick={() => onDelete(apt.id)} className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center hover:bg-destructive/10">
            <Trash2 className="h-3 w-3 text-muted-foreground" />
          </button>
        </div>
      </div>
      {apt.location && (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3" /> {apt.location}
        </p>
      )}
      {isToday && (
        <div className="mt-2 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-semibold inline-block">
          Today's Visit
        </div>
      )}
      {apt.auto_scheduled && !isToday && (
        <span className="mt-2 text-[9px] px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium inline-block">Auto-scheduled</span>
      )}
    </motion.div>
  );
}

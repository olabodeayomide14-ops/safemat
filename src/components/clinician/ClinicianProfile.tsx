import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { User, Shield, Save, BookOpen } from "lucide-react";

interface Props {
  onOpenHipaa: () => void;
}

export function ClinicianProfile({ onOpenHipaa }: Props) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [clinicianProfile, setClinicianProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    if (!user) return;
    fetchProfiles();
  }, [user]);

  const fetchProfiles = async () => {
    if (!user) return;
    const [profileRes, clinicianRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
      supabase.from("clinician_profiles").select("*").eq("user_id", user.id).single(),
    ]);
    if (profileRes.data) {
      setProfile(profileRes.data);
      setFullName(profileRes.data.full_name || "");
      setPhone(profileRes.data.phone || "");
      setAvatarUrl(profileRes.data.avatar_url || "");
    }
    if (clinicianRes.data) {
      setClinicianProfile(clinicianRes.data);
      setBio(clinicianRes.data.bio || "");
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await Promise.all([
        supabase.from("profiles").update({
          full_name: fullName,
          phone: phone || null,
          avatar_url: avatarUrl || null,
        }).eq("user_id", user.id),
        supabase.from("clinician_profiles").update({
          bio: bio || null,
        }).eq("user_id", user.id),
      ]);
      toast({ title: "Profile updated ✓" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 rounded-full gradient-maternal animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
        <User className="h-5 w-5 text-primary" /> My Profile
      </h2>

      {/* Avatar */}
      <div className="bg-card rounded-2xl border border-border p-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center overflow-hidden shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1">
            <Label className="text-xs">Profile Picture URL</Label>
            <Input
              value={avatarUrl}
              onChange={e => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1"
            />
          </div>
        </div>
      </div>

      {/* Editable Info */}
      <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Personal Information</h3>
        <div>
          <Label>Full Name</Label>
          <Input value={fullName} onChange={e => setFullName(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label>Phone Number</Label>
          <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+234 ..." className="mt-1" />
        </div>
        <div>
          <Label>Bio</Label>
          <Textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Brief professional background..." className="mt-1" rows={3} />
        </div>
      </div>

      {/* Read-only Registration Details */}
      {clinicianProfile && (
        <div className="bg-card rounded-2xl border border-border p-4 space-y-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" /> Registration Details
            <span className="text-[10px] text-muted-foreground">(Read-only)</span>
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <ReadOnlyField label="License Number" value={clinicianProfile.license_number} />
            <ReadOnlyField label="Specialization" value={clinicianProfile.specialization} />
            <ReadOnlyField label="Years Experience" value={clinicianProfile.years_experience?.toString() || "—"} />
            <ReadOnlyField label="Medical School" value={clinicianProfile.medical_school || "—"} />
            <ReadOnlyField label="Graduation Year" value={clinicianProfile.graduation_year?.toString() || "—"} />
            <ReadOnlyField label="HIPAA Certification" value={clinicianProfile.hipaa_certification || "—"} />
            <ReadOnlyField label="Hospital Affiliation" value={clinicianProfile.hospital_affiliation || "—"} />
            <ReadOnlyField label="Approval Status" value={clinicianProfile.approval_status} />
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={handleSave} disabled={saving} className="flex-1 gradient-maternal text-primary-foreground">
          <Save className="h-4 w-4 mr-2" /> {saving ? "Saving..." : "Save Changes"}
        </Button>
        <Button variant="outline" onClick={onOpenHipaa} className="flex-1">
          <BookOpen className="h-4 w-4 mr-2" /> HIPAA & Ethics
        </Button>
      </div>
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-secondary rounded-lg p-2">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="font-medium text-foreground capitalize">{value}</p>
    </div>
  );
}

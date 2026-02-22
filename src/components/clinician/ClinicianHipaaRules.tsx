import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, AlertTriangle, Lock, FileText, Users, Eye, Server } from "lucide-react";

interface Props {
  onBack: () => void;
}

export function ClinicianHipaaRules({ onBack }: Props) {
  return (
    <div className="max-w-lg space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <h2 className="text-lg font-display font-bold text-foreground">HIPAA Rules & Ethics</h2>
      </div>

      <div className="bg-primary/5 rounded-2xl p-4 border border-primary/20">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground text-sm">HIPAA Compliance Overview</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          The Health Insurance Portability and Accountability Act (HIPAA) establishes national standards 
          for protecting sensitive patient health information. As a healthcare provider using SafeMaternal, 
          you are required to comply with all HIPAA regulations.
        </p>
      </div>

      <Section
        icon={Lock}
        title="1. Privacy Rule"
        items={[
          "Protect all individually identifiable health information (PHI)",
          "Only access patient records for treatment, payment, or healthcare operations",
          "Do not share patient information with unauthorized individuals",
          "Patients have the right to access, amend, and receive an accounting of disclosures of their PHI",
          "Minimum Necessary Standard: Only access the minimum amount of PHI needed for your task",
        ]}
      />

      <Section
        icon={Server}
        title="2. Security Rule"
        items={[
          "Use strong passwords and never share your login credentials",
          "Log out of the platform when not in use",
          "Do not access patient data from unsecured devices or public networks",
          "Report any suspected data breaches immediately",
          "Enable two-factor authentication when available",
        ]}
      />

      <Section
        icon={AlertTriangle}
        title="3. Breach Notification Rule"
        items={[
          "Report any suspected breach of PHI within 24 hours",
          "A breach includes unauthorized access, use, or disclosure of PHI",
          "Document all incidents and report to your supervisor and SafeMaternal support",
          "Failure to report breaches can result in significant penalties",
        ]}
      />

      <Section
        icon={Users}
        title="4. Patient Rights"
        items={[
          "Patients can request access to their medical records at any time",
          "Patients can request corrections to their health information",
          "Patients must be notified of how their information will be used",
          "Patients can request restrictions on certain uses of their PHI",
          "Respect patient autonomy and informed consent",
        ]}
      />

      <Section
        icon={Eye}
        title="5. Professional Ethics"
        items={[
          "Maintain professional boundaries in all patient communications",
          "Provide evidence-based medical advice only",
          "Declare any conflicts of interest",
          "Maintain cultural sensitivity and respect for diversity",
          "Do not discriminate based on race, gender, religion, or socioeconomic status",
          "Prioritize patient safety above all other considerations",
        ]}
      />

      <Section
        icon={FileText}
        title="6. Documentation & Communication"
        items={[
          "Document all patient interactions accurately and promptly",
          "Use only secure messaging through the SafeMaternal platform",
          "Never discuss patient cases on personal messaging apps or social media",
          "Maintain clear and professional communication at all times",
          "Record clinical decisions and their rationale",
        ]}
      />

      <div className="bg-destructive/5 rounded-2xl p-4 border border-destructive/20">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <h3 className="font-semibold text-foreground text-sm">Penalties for Non-Compliance</h3>
        </div>
        <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside">
          <li>Civil penalties: $100 to $50,000 per violation, up to $1.5M per year</li>
          <li>Criminal penalties: Fines up to $250,000 and imprisonment up to 10 years</li>
          <li>Professional license revocation or suspension</li>
          <li>Immediate termination from SafeMaternal platform</li>
          <li>Reputational damage and loss of patient trust</li>
        </ul>
      </div>

      <div className="bg-card rounded-2xl p-4 border border-border text-center">
        <p className="text-xs text-muted-foreground">
          By using SafeMaternal as a clinician/midwife, you acknowledge that you have read, understood, 
          and agree to comply with all HIPAA regulations and professional ethics standards outlined above.
        </p>
        <p className="text-[10px] text-muted-foreground mt-2">Last updated: February 2026</p>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, items }: { icon: any; title: string; items: string[] }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="font-semibold text-foreground text-sm">{title}</h3>
      </div>
      <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

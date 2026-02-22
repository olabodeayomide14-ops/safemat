import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Handshake, Gift, Building2, Users, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingFooter } from "@/components/landing/LandingFooter";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
};

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

export default function PartnerPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    toast({ title: "Thank you! 💕", description: "We'll be in touch within 48 hours." });
  };

  return (
    <div className="min-h-screen bg-background">
      <LandingNav />

      {/* Hero */}
      <section className="pt-32 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 text-accent text-xs font-semibold mb-6">
              <Handshake className="w-3.5 h-3.5" /> Partner With Us
            </div>
            <h1 className="text-4xl sm:text-5xl font-display font-bold text-foreground mb-6">
              Help Us <span className="text-gradient">Save Lives</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Whether through donations, hospital partnerships, or volunteer support — your contribution directly impacts 
              the survival of mothers and babies across Nigeria.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Ways to Help */}
      <section className="py-20 bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {[
              {
                icon: Gift,
                title: "Donate",
                description: "Fund prenatal care kits, subsidize clinician access, or sponsor a mother's complete pregnancy journey on the platform.",
                items: [
                  "₦5,000 — One month of clinician chat access",
                  "₦25,000 — Full prenatal care kit for a mother",
                  "₦100,000 — Sponsor an entire pregnancy journey",
                ],
              },
              {
                icon: Building2,
                title: "Hospital Partnership",
                description: "Register your hospital on SafeMaternal, enroll patients digitally, and access real-time dashboards for maternal health outcomes.",
                items: [
                  "Free platform access for registered hospitals",
                  "Dedicated onboarding and training support",
                  "Integration with existing hospital systems",
                ],
              },
              {
                icon: Users,
                title: "Volunteer & Advocate",
                description: "Help spread awareness, train community health workers, or contribute your skills to the SafeMaternal platform.",
                items: [
                  "Community health outreach programs",
                  "Translation and localization support",
                  "Technical volunteering and code contributions",
                ],
              },
            ].map((item) => (
              <motion.div key={item.title} variants={fadeUp} className="bg-card rounded-2xl p-8 border border-border hover-lift">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-5">
                  <item.icon className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-xl font-display font-bold text-foreground mb-3">{item.title}</h3>
                <p className="text-sm text-muted-foreground mb-5 leading-relaxed">{item.description}</p>
                <ul className="space-y-2.5">
                  {item.items.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                      {point}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-24">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div className="text-center mb-10">
              <h2 className="text-3xl font-display font-bold text-foreground mb-3">Get In Touch</h2>
              <p className="text-muted-foreground">Tell us how you'd like to partner. We'll respond within 48 hours.</p>
            </div>

            {submitted ? (
              <div className="bg-card rounded-2xl p-10 border border-border text-center">
                <div className="w-16 h-16 rounded-full bg-maternal-green-light flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-8 h-8 text-accent" />
                </div>
                <h3 className="text-xl font-display font-bold text-foreground mb-2">Message Sent!</h3>
                <p className="text-muted-foreground">Thank you for your interest in partnering with SafeMaternal. We'll be in touch soon.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bg-card rounded-2xl p-8 border border-border space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Your Name</Label>
                    <Input placeholder="Full name" className="mt-1.5" required />
                  </div>
                  <div>
                    <Label>Organization</Label>
                    <Input placeholder="Company / NGO" className="mt-1.5" />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" placeholder="you@example.com" className="mt-1.5" required />
                </div>
                <div>
                  <Label>How would you like to help?</Label>
                  <Textarea placeholder="Tell us about your interest — donations, partnership, volunteering..." className="mt-1.5" rows={4} required />
                </div>
                <Button type="submit" className="w-full gradient-maternal text-primary-foreground shadow-maternal hover:opacity-90 h-12 rounded-xl">
                  Send Message <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            )}
          </motion.div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}

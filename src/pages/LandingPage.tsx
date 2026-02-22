import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, Activity, Users, Stethoscope, Brain, ArrowRight, Building2, Phone, Heart, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingFooter } from "@/components/landing/LandingFooter";

const stats = [
  { value: "7.2M", label: "Births per year in Nigeria", icon: Heart },
  { value: "75,000+", label: "Annual maternal deaths", icon: Activity },
  { value: "240,000+", label: "Birth abnormalities annually", icon: Shield },
  { value: "#4", label: "Highest maternal mortality globally", icon: Users },
];

const features = [
  {
    icon: Brain,
    title: "AI-Powered Risk Detection",
    description: "Intelligent monitoring of symptoms, vitals, and check-in patterns to detect high-risk pregnancies early — before complications escalate.",
  },
  {
    icon: Stethoscope,
    title: "HIPAA-Verified Clinicians",
    description: "Every clinician undergoes rigorous credential verification and HIPAA compliance checks. Real doctors, real accountability.",
  },
  {
    icon: Phone,
    title: "Direct Chat & Telehealth",
    description: "Pregnant mothers can message or call their assigned clinician directly — no waiting rooms, no gatekeeping, no delays.",
  },
  {
    icon: Building2,
    title: "Hospital Integration",
    description: "Hospitals register, enroll patients, assign clinicians, and monitor outcomes — all from a unified dashboard.",
  },
  {
    icon: Users,
    title: "Community & Peer Support",
    description: "A moderated community space where mothers share experiences, ask questions, and support each other through every trimester.",
  },
  {
    icon: Lock,
    title: "Enterprise-Grade Security",
    description: "HIPAA-compliant data handling, role-based access control, and strict security policies ensure patient information stays protected.",
  },
];

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.25, 0.1, 0.25, 1] as const } },
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />

      {/* Hero Section */}
      <section className="pt-28 pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card text-xs font-semibold text-muted-foreground mb-8">
              <Shield className="w-3.5 h-3.5 text-primary" />
              Secure Maternal Healthcare Platform
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-foreground leading-[1.1] mb-6">
              Every Mother
              <br />
              <span className="text-gradient">Deserves to Survive</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">
              SafeMaternal connects expectant mothers with verified clinicians, AI-powered risk detection, 
              and real-time monitoring — so no pregnancy is left unprotected.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/auth?signup=true">
                <Button size="lg" className="gradient-maternal text-primary-foreground shadow-maternal hover:opacity-90 transition-opacity h-12 px-8 text-sm font-semibold rounded-lg">
                  Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/about">
                <Button size="lg" variant="outline" className="h-12 px-8 text-sm font-semibold rounded-lg">
                  Learn More
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 border-y border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-10"
          >
            <motion.p variants={fadeUp} className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">The Crisis</motion.p>
            <motion.h2 variants={fadeUp} className="text-2xl sm:text-3xl font-display font-bold text-foreground">
              Nigeria's Maternal Health Emergency
            </motion.h2>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {stats.map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="bg-card rounded-lg p-5 border border-border hover-lift text-center"
              >
                <stat.icon className="w-6 h-6 text-primary mx-auto mb-2" />
                <p className="text-2xl sm:text-3xl font-display font-bold text-foreground">{stat.value}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">Platform</motion.p>
            <motion.h2 variants={fadeUp} className="text-2xl sm:text-3xl font-display font-bold text-foreground mb-3">
              Not Just Another Health App
            </motion.h2>
            <motion.p variants={fadeUp} className="text-sm text-muted-foreground max-w-lg mx-auto">
              A full maternal health ecosystem — connecting patients, clinicians, hospitals, and AI into one secure, compliant platform.
            </motion.p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={fadeUp}
                className="group bg-card rounded-lg p-6 border border-border hover-lift"
              >
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                  <feature.icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-base font-display font-bold text-foreground mb-1.5">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Target Audience */}
      <section className="py-24 border-y border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">Who It's For</motion.p>
            <motion.h2 variants={fadeUp} className="text-2xl sm:text-3xl font-display font-bold text-foreground">
              Built for Everyone in the Care Chain
            </motion.h2>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            {[
              {
                icon: Heart,
                title: "Expectant Mothers",
                description: "Track your pregnancy, check in daily, chat with your clinician, and get AI-powered health insights — all from your phone.",
              },
              {
                icon: Stethoscope,
                title: "Clinicians & Midwives",
                description: "Get verified on the platform, receive patient assignments, monitor high-risk cases, and communicate directly with patients.",
              },
              {
                icon: Building2,
                title: "Hospitals & NGOs",
                description: "Register your facility, enroll patients, onboard doctors, and track maternal health outcomes across your organization.",
              },
            ].map((item) => (
              <motion.div
                key={item.title}
                variants={fadeUp}
                className="bg-card rounded-lg p-7 border border-border hover-lift text-center"
              >
                <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mx-auto mb-5">
                  <item.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-display font-bold text-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-card rounded-lg p-10 sm:p-14 border border-border shadow-maternal"
          >
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground mb-3">
              Join the Movement
            </h2>
            <p className="text-sm text-muted-foreground mb-8 max-w-md mx-auto">
              Whether you're an expectant mother, a healthcare provider, or a hospital — SafeMaternal is your partner in safe motherhood.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/auth?signup=true">
                <Button size="lg" className="gradient-maternal text-primary-foreground shadow-maternal hover:opacity-90 h-12 px-8 text-sm font-semibold rounded-lg">
                  Create Free Account <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/partner">
                <Button size="lg" variant="outline" className="h-12 px-8 text-sm font-semibold rounded-lg">
                  Partner With Us
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}

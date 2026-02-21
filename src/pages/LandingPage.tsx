import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Shield, Activity, Users, Stethoscope, Brain, ArrowRight, Building2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingFooter } from "@/components/landing/LandingFooter";
import heroImage from "@/assets/hero-maternal.jpg";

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
    description: "Our intelligent system monitors symptoms, vitals, and check-in patterns to detect high-risk pregnancies early — before complications escalate.",
  },
  {
    icon: Stethoscope,
    title: "HIPAA-Verified Clinicians",
    description: "Every clinician on MatSafe undergoes rigorous credential verification and HIPAA compliance checks. Real doctors, real accountability.",
  },
  {
    icon: Phone,
    title: "Direct Chat & Telehealth",
    description: "Pregnant mothers can message or call their assigned clinician directly — no waiting rooms, no gatekeeping, no delays.",
  },
  {
    icon: Building2,
    title: "Hospital Integration",
    description: "Hospitals can register, enroll patients, assign clinicians, and monitor outcomes — all from a unified dashboard.",
  },
  {
    icon: Users,
    title: "Community & Peer Support",
    description: "A moderated community space where mothers can share experiences, ask questions, and support each other through every trimester.",
  },
  {
    icon: Shield,
    title: "Enterprise-Grade Security",
    description: "HIPAA-compliant data handling, role-based access control, and strict security policies ensure patient information stays protected at all times.",
  },
];

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img src={heroImage} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-8">
              <Heart className="w-3.5 h-3.5" />
              Maternal Healthcare, Reimagined
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-7xl font-display font-bold text-foreground leading-[1.1] mb-6">
              Every Mother
              <br />
              <span className="text-gradient">Deserves to Survive</span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              MatSafe connects expectant mothers with verified clinicians, AI-powered risk detection, 
              and real-time monitoring — so no pregnancy is left unprotected.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/auth?signup=true">
                <Button size="lg" className="gradient-maternal text-primary-foreground shadow-maternal hover:opacity-90 transition-opacity h-13 px-8 text-base rounded-xl">
                  Get Started Free <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/about">
                <Button size="lg" variant="outline" className="h-13 px-8 text-base rounded-xl">
                  Learn More
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-12"
          >
            <motion.p variants={fadeUp} className="text-sm font-semibold text-primary uppercase tracking-widest mb-3">The Crisis</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl font-display font-bold text-foreground">
              Nigeria's Maternal Health Emergency
            </motion.h2>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6"
          >
            {stats.map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="bg-card rounded-2xl p-6 border border-border hover-lift text-center"
              >
                <stat.icon className="w-8 h-8 text-primary mx-auto mb-3" />
                <p className="text-3xl sm:text-4xl font-display font-bold text-foreground">{stat.value}</p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Why Different Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-16"
          >
            <motion.p variants={fadeUp} className="text-sm font-semibold text-accent uppercase tracking-widest mb-3">Why MatSafe</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
              Not Just Another Health App
            </motion.h2>
            <motion.p variants={fadeUp} className="text-muted-foreground max-w-2xl mx-auto">
              MatSafe is a full maternal health ecosystem — connecting patients, clinicians, hospitals, and AI into one secure, compliant platform.
            </motion.p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={fadeUp}
                className="group bg-card rounded-2xl p-7 border border-border hover-lift"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-display font-bold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Target Audience */}
      <section className="py-24 bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-16"
          >
            <motion.p variants={fadeUp} className="text-sm font-semibold text-primary uppercase tracking-widest mb-3">Who It's For</motion.p>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl font-display font-bold text-foreground">
              Built for Everyone in the Care Chain
            </motion.h2>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {[
              {
                icon: Heart,
                title: "Expectant Mothers",
                description: "Track your pregnancy, check in daily, chat with your clinician, and get AI-powered health insights — all from your phone.",
                color: "text-primary",
                bg: "bg-maternal-coral-light",
              },
              {
                icon: Stethoscope,
                title: "Clinicians & Midwives",
                description: "Get verified on the platform, receive patient assignments, monitor high-risk cases, and communicate directly with patients.",
                color: "text-accent",
                bg: "bg-maternal-green-light",
              },
              {
                icon: Building2,
                title: "Hospitals & NGOs",
                description: "Register your facility, enroll patients, onboard doctors, and track maternal health outcomes across your organization.",
                color: "text-maternal-purple",
                bg: "bg-maternal-purple-light",
              },
            ].map((item) => (
              <motion.div
                key={item.title}
                variants={fadeUp}
                className="bg-card rounded-2xl p-8 border border-border hover-lift text-center"
              >
                <div className={`w-16 h-16 rounded-2xl ${item.bg} flex items-center justify-center mx-auto mb-6`}>
                  <item.icon className={`w-8 h-8 ${item.color}`} />
                </div>
                <h3 className="text-xl font-display font-bold text-foreground mb-3">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-card rounded-3xl p-10 sm:p-16 border border-border shadow-maternal-lg relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1 gradient-maternal" />
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
              Join the Movement
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Whether you're an expectant mother, a healthcare provider, or a hospital — MatSafe is your partner in safe motherhood.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/auth?signup=true">
                <Button size="lg" className="gradient-maternal text-primary-foreground shadow-maternal hover:opacity-90 h-13 px-8 text-base rounded-xl">
                  Create Free Account <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/partner">
                <Button size="lg" variant="outline" className="h-13 px-8 text-base rounded-xl">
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

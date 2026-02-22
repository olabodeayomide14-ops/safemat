import { motion } from "framer-motion";
import { Heart, Shield, Users, Target, Eye, Lightbulb } from "lucide-react";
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

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />

      {/* Hero */}
      <section className="pt-32 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6">
              <Heart className="w-3.5 h-3.5" /> About SafeMaternal
            </div>
            <h1 className="text-4xl sm:text-5xl font-display font-bold text-foreground mb-6">
              Our Mission: <span className="text-gradient">Zero Preventable</span> Maternal Deaths
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              SafeMaternal was born from a simple yet urgent truth: no woman should die giving life. 
              We're building the technology infrastructure to make maternal healthcare accessible, intelligent, and accountable across Nigeria.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Values */}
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
                icon: Eye,
                title: "Our Vision",
                description: "A Nigeria where every pregnancy is monitored, every risk is detected early, and every mother returns home safely with her child.",
              },
              {
                icon: Target,
                title: "Our Mission",
                description: "To reduce maternal mortality by connecting mothers with verified clinicians through AI-powered technology, making quality prenatal care universally accessible.",
              },
              {
                icon: Lightbulb,
                title: "Our Approach",
                description: "We combine artificial intelligence, telemedicine, and community support in a single platform — designed for mobile-first users in low-resource settings.",
              },
            ].map((item) => (
              <motion.div key={item.title} variants={fadeUp} className="bg-card rounded-2xl p-8 border border-border hover-lift">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5">
                  <item.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-display font-bold text-foreground mb-3">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Story */}
      <section className="py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl font-display font-bold text-foreground mb-8">The Problem We're Solving</h2>
            <div className="space-y-6 text-muted-foreground leading-relaxed">
              <p>
                Nigeria accounts for nearly <strong className="text-foreground">14% of all global maternal deaths</strong> — 
                the second-highest absolute number worldwide. Over <strong className="text-foreground">75,000 mothers die annually</strong> from 
                complications during pregnancy and childbirth, most of which are entirely preventable.
              </p>
              <p>
                With <strong className="text-foreground">7.2 million births per year</strong>, Nigeria's maternal health system is overwhelmed. 
                Rural areas lack clinicians. Urban hospitals lack coordination. And mothers — especially first-time mothers — often don't know 
                the warning signs until it's too late.
              </p>
              <p>
                An estimated <strong className="text-foreground">240,000 babies are born with congenital abnormalities</strong> each year, 
                many of which could be detected earlier with proper monitoring and prenatal screening.
              </p>
              <p>
                SafeMaternal exists to close this gap. By leveraging AI for early risk detection, connecting verified clinicians directly with patients, 
                and providing hospitals with real-time dashboards, we aim to build a safety net that catches what the system misses.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Security */}
      <section className="py-20 bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
          >
            <motion.div variants={fadeUp} className="text-center mb-12">
              <h2 className="text-3xl font-display font-bold text-foreground mb-4">Security & Compliance</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">Patient data is sacred. Here's how we protect it.</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { icon: Shield, title: "HIPAA Compliant", desc: "All data handling follows HIPAA guidelines. Every clinician is verified for compliance." },
                { icon: Users, title: "Role-Based Access", desc: "Patients, clinicians, hospitals, and operators each see only what they need — nothing more." },
                { icon: Heart, title: "Encrypted & Secure", desc: "End-to-end encryption, row-level security, and secure authentication protect every interaction." },
              ].map((item) => (
                <motion.div key={item.title} variants={fadeUp} className="bg-card rounded-2xl p-6 border border-border text-center hover-lift">
                  <item.icon className="w-8 h-8 text-accent mx-auto mb-4" />
                  <h3 className="text-lg font-display font-bold text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronRight, Clock, Sparkles } from "lucide-react";

interface Article {
  id: string;
  title: string;
  summary: string | null;
  content: string;
  category: string;
  pregnancy_week: number;
  image_url: string | null;
  external_link: string | null;
  created_at: string;
}

interface EducationPageProps {
  patient: PatientData | null;
  weeksPregnant: number | null;
}

const CATEGORIES = ["All", "Nutrition", "Exercise", "Baby Development", "Mental Health", "Labor & Delivery"];

export function EducationPage({ patient, weeksPregnant }: EducationPageProps) {
  const { user } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);

  useEffect(() => {
    fetchArticles();
  }, [weeksPregnant]);

  const fetchArticles = async () => {
    setLoading(true);
    let query = supabase
      .from("education_articles")
      .select("*")
      .eq("published", true)
      .order("pregnancy_week", { ascending: true });

    // Filter articles within ±3 weeks of current gestational age
    if (weeksPregnant !== null) {
      query = query
        .gte("pregnancy_week", Math.max(1, weeksPregnant - 3))
        .lte("pregnancy_week", Math.min(42, weeksPregnant + 3));
    }

    const { data } = await query.limit(30);
    setArticles((data as Article[]) || []);
    setLoading(false);
  };

  const filtered = activeCategory === "All"
    ? articles
    : articles.filter(a => a.category.toLowerCase() === activeCategory.toLowerCase());

  return (
    <div className="patient-container patient-safe-bottom">
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <div className="patient-container-inner flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-maternal-purple-light flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-maternal-purple" />
          </div>
          <div>
            <h2 className="patient-heading text-foreground">Learn</h2>
            <p className="patient-caption text-muted-foreground">
              {weeksPregnant ? `Week ${weeksPregnant} guides & tips` : "Pregnancy guides & tips"}
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="patient-container-inner overflow-x-auto scrollbar-hide -mx-1 px-1">
          <div className="flex gap-2 pb-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeCategory === cat
                    ? "gradient-primary text-primary-foreground shadow-maternal"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="patient-content">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-card rounded-2xl border border-border p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-maternal-purple-light flex items-center justify-center mx-auto mb-3">
              <BookOpen className="h-5 w-5 text-maternal-purple" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">No articles yet</p>
            <p className="patient-caption text-muted-foreground">
              {activeCategory !== "All" ? "Try a different category." : "Content for your week is being prepared."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Featured article (first one) */}
            {filtered.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-2xl border border-border overflow-hidden"
              >
                {filtered[0].image_url && (
                  <div className="w-full h-36 bg-muted overflow-hidden">
                    <img
                      src={filtered[0].image_url}
                      alt={filtered[0].title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                      Week {filtered[0].pregnancy_week}
                    </span>
                    <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                      {filtered[0].category}
                    </span>
                  </div>
                  <h3 className="patient-section-title text-foreground mb-1">{filtered[0].title}</h3>
                  {filtered[0].summary && (
                    <p className="patient-caption text-muted-foreground mb-3 line-clamp-2">{filtered[0].summary}</p>
                  )}
                  <button
                    onClick={() => setExpandedArticle(expandedArticle === filtered[0].id ? null : filtered[0].id)}
                    className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    {expandedArticle === filtered[0].id ? "Show less" : "Read more"}
                    <ChevronRight className="h-3 w-3" />
                  </button>
                  <AnimatePresence>
                    {expandedArticle === filtered[0].id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 pt-3 border-t border-border">
                          <p className="patient-body text-foreground whitespace-pre-wrap leading-relaxed">{filtered[0].content}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {/* Remaining articles */}
            {filtered.slice(1).map((article, idx) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="bg-card rounded-2xl border border-border p-3.5"
              >
                <div className="flex items-start gap-3">
                  {article.image_url ? (
                    <div className="w-16 h-16 rounded-xl bg-muted overflow-hidden shrink-0">
                      <img src={article.image_url} alt={article.title} className="w-full h-full object-cover" loading="lazy" />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-maternal-purple-light flex items-center justify-center shrink-0">
                      <BookOpen className="h-5 w-5 text-maternal-purple" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[9px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">
                        Wk {article.pregnancy_week}
                      </span>
                      <span className="text-[9px] text-muted-foreground">{article.category}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-foreground line-clamp-2 mb-0.5">{article.title}</h4>
                    {article.summary && (
                      <p className="patient-caption text-muted-foreground line-clamp-1">{article.summary}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setExpandedArticle(expandedArticle === article.id ? null : article.id)}
                  className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  {expandedArticle === article.id ? "Show less" : "Read more"}
                  <ChevronRight className="h-3 w-3" />
                </button>
                <AnimatePresence>
                  {expandedArticle === article.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 pt-3 border-t border-border">
                        <p className="patient-body text-foreground whitespace-pre-wrap leading-relaxed">{article.content}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

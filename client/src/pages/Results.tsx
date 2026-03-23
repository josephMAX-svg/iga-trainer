import { useLocation, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useTheme } from "@/components/ThemeProvider";
import { Moon, Sun, RotateCcw, Home, Trophy, Target, TrendingUp } from "lucide-react";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";

const IGA_GRADES = [
  { grade: 0, label: "Grado 0 — Limpia", color: "emerald" },
  { grade: 1, label: "Grado 1 — Casi limpia", color: "lime" },
  { grade: 2, label: "Grado 2 — Leve", color: "yellow" },
  { grade: 3, label: "Grado 3 — Moderada", color: "orange" },
  { grade: 4, label: "Grado 4 — Severa", color: "red" },
];

const GRADE_COLORS: Record<string, string> = {
  emerald: "bg-emerald-500",
  lime: "bg-lime-500",
  yellow: "bg-yellow-500",
  orange: "bg-orange-500",
  red: "bg-red-500",
};

const GRADE_TEXT: Record<string, string> = {
  emerald: "text-emerald-700 dark:text-emerald-300",
  lime: "text-lime-700 dark:text-lime-300",
  yellow: "text-yellow-700 dark:text-yellow-300",
  orange: "text-orange-700 dark:text-orange-300",
  red: "text-red-700 dark:text-red-300",
};

function getPerformanceLabel(accuracy: number) {
  if (accuracy >= 90) return { label: "Excelente calibración", icon: "🏆", color: "text-emerald-600 dark:text-emerald-400" };
  if (accuracy >= 75) return { label: "Buena calibración", icon: "🎯", color: "text-lime-600 dark:text-lime-400" };
  if (accuracy >= 60) return { label: "Calibración aceptable", icon: "📈", color: "text-yellow-600 dark:text-yellow-400" };
  return { label: "Necesita más práctica", icon: "🔄", color: "text-orange-600 dark:text-orange-400" };
}

export default function Results() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [, navigate] = useLocation();
  const { theme, toggleTheme } = useTheme();

  const { data: session, isLoading } = useQuery({
    queryKey: ["/api/session", parseInt(sessionId || "0")],
    enabled: !!sessionId,
  });

  const { data: answers = [] } = useQuery<any[]>({
    queryKey: ["/api/session", parseInt(sessionId || "0"), "answers"],
    queryFn: async () => {
      const res = await fetch(`/api/session/${sessionId}/answers`);
      return res.json();
    },
    enabled: !!sessionId,
  });

  if (isLoading || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Cargando resultados...</div>
      </div>
    );
  }

  const s = session as any;
  const totalAnswered = s.totalAnswered ?? 0;
  const totalCorrect = s.totalCorrect ?? 0;
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const performance = getPerformanceLabel(accuracy);

  const gradeStats = IGA_GRADES.map(({ grade, label, color }) => {
    const total = s[`grade${grade}Total`] ?? 0;
    const correct = s[`grade${grade}Correct`] ?? 0;
    const acc = total > 0 ? Math.round((correct / total) * 100) : null;
    return { grade, label, color, total, correct, acc };
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none">
            <rect width="32" height="32" rx="8" fill="hsl(var(--primary))" />
            <circle cx="16" cy="16" r="7" stroke="white" strokeWidth="2" fill="none" />
            <circle cx="16" cy="16" r="3" fill="white" />
          </svg>
          <span className="font-semibold">IGA Trainer — Resultados</span>
        </div>
        <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-accent transition-colors">
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        {/* Score hero */}
        <div className="text-center mb-12">
          <div className="text-6xl mb-3">{performance.icon}</div>
          <h1 className={`text-3xl font-bold mb-2 ${performance.color}`}>{performance.label}</h1>
          <div className="flex items-center justify-center gap-2 text-5xl font-black tracking-tight mb-4">
            <span>{accuracy}%</span>
          </div>
          <p className="text-muted-foreground">
            {totalCorrect} correctas de {totalAnswered} imágenes evaluadas
          </p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          <div className="bg-card border border-card-border rounded-xl p-4 text-center">
            <Target size={20} className="text-primary mx-auto mb-2" />
            <div className="text-2xl font-bold">{totalAnswered}</div>
            <div className="text-xs text-muted-foreground mt-1">Imágenes evaluadas</div>
          </div>
          <div className="bg-card border border-card-border rounded-xl p-4 text-center">
            <Trophy size={20} className="text-emerald-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{totalCorrect}</div>
            <div className="text-xs text-muted-foreground mt-1">Respuestas correctas</div>
          </div>
          <div className="bg-card border border-card-border rounded-xl p-4 text-center">
            <TrendingUp size={20} className="text-blue-500 mx-auto mb-2" />
            <div className="text-2xl font-bold">{accuracy}%</div>
            <div className="text-xs text-muted-foreground mt-1">Precisión total</div>
          </div>
        </div>

        {/* Grade breakdown */}
        <div className="bg-card border border-card-border rounded-xl p-6 mb-8">
          <h2 className="font-semibold mb-5">Rendimiento por grado IGA</h2>
          <div className="space-y-4">
            {gradeStats.map(({ grade, label, color, total, correct, acc }) => (
              <div key={grade}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className={`font-medium ${GRADE_TEXT[color]}`}>{label}</span>
                  <span className="text-muted-foreground text-xs">
                    {acc !== null ? (
                      <span>{correct}/{total} ({acc}%)</span>
                    ) : (
                      <span className="italic">Sin datos</span>
                    )}
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  {acc !== null && (
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${GRADE_COLORS[color]}`}
                      style={{ width: `${acc}%` }}
                    />
                  )}
                  {acc === null && (
                    <div className="h-full rounded-full bg-muted-foreground/20" style={{ width: "100%" }} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weak grades alert */}
        {gradeStats.some(g => g.acc !== null && g.acc < 70) && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-8">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300 mb-1">Áreas a reforzar:</p>
            <ul className="text-sm text-amber-700 dark:text-amber-400 space-y-1">
              {gradeStats
                .filter(g => g.acc !== null && g.acc < 70)
                .map(g => (
                  <li key={g.grade}>• {g.label} — {g.acc}% de precisión ({g.total} casos)</li>
                ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button className="flex-1" onClick={() => navigate("/trainer?session=" + sessionId + "&restart=1")} data-testid="btn-practice-again">
            <RotateCcw size={16} className="mr-2" /> Practicar de nuevo
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => navigate("/")} data-testid="btn-home">
            <Home size={16} className="mr-2" /> Inicio
          </Button>
        </div>
      </main>

      <PerplexityAttribution />
    </div>
  );
}

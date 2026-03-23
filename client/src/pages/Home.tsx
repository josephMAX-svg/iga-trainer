import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";
import { Moon, Sun, Brain, Target, BarChart3, Upload, CheckCircle } from "lucide-react";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";

const IGA_GRADES = [
  { grade: 0, label: "Grado 0 — Limpia", desc: "Sin lesiones inflamatorias ni no inflamatorias", color: "text-emerald-600 dark:text-emerald-400" },
  { grade: 1, label: "Grado 1 — Casi limpia", desc: "Raras lesiones no inflamatorias; máximo 1 lesión inflamatoria pequeña", color: "text-lime-600 dark:text-lime-400" },
  { grade: 2, label: "Grado 2 — Leve", desc: "Algunas lesiones no inflamatorias; pocas inflamatorias (pápulas/pústulas) sin nódulos", color: "text-yellow-600 dark:text-yellow-400" },
  { grade: 3, label: "Grado 3 — Moderada", desc: "Muchas lesiones no inflamatorias; puede tener algunas inflamatorias; máximo 1 nódulo pequeño", color: "text-orange-600 dark:text-orange-400" },
  { grade: 4, label: "Grado 4 — Severa", desc: "Muchas lesiones no inflamatorias e inflamatorias; pocos nódulos", color: "text-red-600 dark:text-red-400" },
];

export default function Home() {
  const [, navigate] = useLocation();
  const { theme, toggleTheme } = useTheme();

  const createSession = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/session");
      return res.json();
    },
    onSuccess: (session) => {
      navigate(`/trainer?session=${session.id}`);
    },
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 32 32" className="w-8 h-8" aria-label="IGA Trainer logo" fill="none">
            <rect width="32" height="32" rx="8" fill="hsl(var(--primary))" />
            <circle cx="16" cy="16" r="7" stroke="white" strokeWidth="2" fill="none" />
            <circle cx="16" cy="16" r="3" fill="white" />
            <path d="M16 5v3M16 24v3M5 16h3M24 16h3" stroke="white" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="font-bold text-lg tracking-tight">IGA Trainer</span>
        </div>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-accent transition-colors"
          aria-label="Toggle theme"
          data-testid="theme-toggle"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16">
        {/* Hero */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-6">
            <Brain size={14} />
            Entrenamiento clínico — Escala IGA
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Practica la Escala IGA de Acné
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto leading-relaxed">
            Ve una imagen, asigna tu grado IGA (0–4) y recibe retroalimentación inmediata. 
            Ideal para calibrar tu evaluación clínica antes de ensayos.
          </p>
        </div>

        {/* How it works */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {[
            { icon: <Target size={22} />, title: "1. Ve la imagen", desc: "Se muestra una foto de acné facial del dataset ACNE04 (etiquetada por dermatólogos)" },
            { icon: <Brain size={22} />, title: "2. Asigna el grado", desc: "Selecciona el grado IGA que crees correcto: 0 (limpia) a 4 (severa)" },
            { icon: <BarChart3 size={22} />, title: "3. Revisa resultado", desc: "Ves el grado correcto, la descripción oficial FDA y tus estadísticas acumuladas" },
          ].map((step) => (
            <div key={step.title} className="bg-card border border-card-border rounded-xl p-6">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                {step.icon}
              </div>
              <h3 className="font-semibold mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* IGA reference card */}
        <div className="bg-card border border-card-border rounded-xl p-6 mb-12">
          <h2 className="font-semibold text-base mb-4 flex items-center gap-2">
            <CheckCircle size={16} className="text-primary" />
            Referencia rápida — Criterios IGA (FDA)
          </h2>
          <div className="space-y-3">
            {IGA_GRADES.map(({ grade, label, desc, color }) => (
              <div key={grade} className="flex items-start gap-3 text-sm">
                <span className={`font-bold text-base w-6 shrink-0 ${color}`}>{grade}</span>
                <div>
                  <span className="font-medium">{label.split("—")[1].trim()}</span>
                  <span className="text-muted-foreground ml-2">{desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Setup info */}
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-5 mb-10">
          <div className="flex gap-3">
            <Upload size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-amber-800 dark:text-amber-300 mb-1">¿Cómo cargar tus imágenes?</p>
              <p className="text-amber-700 dark:text-amber-400 leading-relaxed">
                Extrae el archivo <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">Classification.tar</code> y copia las imágenes por grado a la carpeta:{" "}
                <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">uploads/acne/grade_0/</code>,{" "}
                <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">grade_1/</code>, …,{" "}
                <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">grade_4/</code>.
                El sistema las detecta automáticamente.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Button
            size="lg"
            onClick={() => createSession.mutate()}
            disabled={createSession.isPending}
            data-testid="start-session"
            className="px-10 py-3 text-base"
          >
            {createSession.isPending ? "Iniciando..." : "Comenzar práctica"}
          </Button>
          <p className="text-xs text-muted-foreground mt-3">
            Cada sesión es independiente. Las imágenes se muestran en orden aleatorio.
          </p>
        </div>
      </main>

      <PerplexityAttribution />
    </div>
  );
}

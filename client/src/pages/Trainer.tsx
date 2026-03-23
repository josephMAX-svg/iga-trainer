import { useState, useEffect, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useTheme } from "@/components/ThemeProvider";
import { Moon, Sun, ArrowRight, CheckCircle, XCircle, RotateCcw, BarChart3, ChevronLeft, Loader2 } from "lucide-react";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";

const IGA_GRADES = [
  { grade: 0, label: "0 — Limpia", shortDesc: "Sin lesiones", color: "emerald", borderClass: "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40", textClass: "text-emerald-700 dark:text-emerald-300" },
  { grade: 1, label: "1 — Casi limpia", shortDesc: "Raras lesiones no inflamatorias", color: "lime", borderClass: "border-lime-400 bg-lime-50 dark:bg-lime-950/40", textClass: "text-lime-700 dark:text-lime-300" },
  { grade: 2, label: "2 — Leve", shortDesc: "Pocas inflamatorias, sin nódulos", color: "yellow", borderClass: "border-yellow-400 bg-yellow-50 dark:bg-yellow-950/40", textClass: "text-yellow-700 dark:text-yellow-300" },
  { grade: 3, label: "3 — Moderada", shortDesc: "Varias inflamatorias, ≤1 nódulo", color: "orange", borderClass: "border-orange-400 bg-orange-50 dark:bg-orange-950/40", textClass: "text-orange-700 dark:text-orange-300" },
  { grade: 4, label: "4 — Severa", shortDesc: "Muchas inflamatorias, pocos nódulos", color: "red", borderClass: "border-red-400 bg-red-50 dark:bg-red-950/40", textClass: "text-red-700 dark:text-red-300" },
];

const FDA_DESCRIPTIONS: Record<number, string> = {
  0: "Piel limpia, sin lesiones inflamatorias ni no inflamatorias.",
  1: "Casi limpia: raras lesiones no inflamatorias con no más de 1 lesión inflamatoria pequeña.",
  2: "Leve: mayor que grado 1; algunas lesiones no inflamatorias con pocas inflamatorias (pápulas/pústulas), sin nódulos.",
  3: "Moderada: mayor que grado 2; hasta muchas lesiones no inflamatorias y algunas inflamatorias, pero no más de 1 nódulo pequeño.",
  4: "Severa: mayor que grado 3; hasta muchas lesiones no inflamatorias e inflamatorias, pero pocos nódulos.",
};

interface ImageItem {
  path: string;
  grade: number;
  filename: string;
}

export default function Trainer() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const sessionId = parseInt(params.get("session") || "0");
  const { theme, toggleTheme } = useTheme();
  const qc = useQueryClient();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedGrade, setSelectedGrade] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [imageError, setImageError] = useState(false);

  // Load images
  const { data: images = [], isLoading: imagesLoading } = useQuery<ImageItem[]>({
    queryKey: ["/api/images"],
    staleTime: Infinity,
  });

  // Load session stats
  const { data: session } = useQuery({
    queryKey: ["/api/session", sessionId],
    enabled: !!sessionId,
    refetchInterval: false,
  });

  const submitAnswer = useMutation({
    mutationFn: async ({ imagePath, correctGrade, userGrade }: { imagePath: string; correctGrade: number; userGrade: number }) => {
      const res = await apiRequest("POST", `/api/session/${sessionId}/answer`, { imagePath, correctGrade, userGrade });
      return res.json();
    },
    onSuccess: (data) => {
      setIsCorrect(data.isCorrect);
      setRevealed(true);
      qc.invalidateQueries({ queryKey: ["/api/session", sessionId] });
    },
  });

  const currentImage = images[currentIndex];

  const handleGradeSelect = useCallback((grade: number) => {
    if (revealed) return;
    setSelectedGrade(grade);
  }, [revealed]);

  const handleReveal = useCallback(() => {
    if (selectedGrade === null || !currentImage) return;
    submitAnswer.mutate({
      imagePath: currentImage.path,
      correctGrade: currentImage.grade,
      userGrade: selectedGrade,
    });
  }, [selectedGrade, currentImage, submitAnswer]);

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= images.length) {
      navigate(`/results/${sessionId}`);
      return;
    }
    setCurrentIndex(i => i + 1);
    setSelectedGrade(null);
    setRevealed(false);
    setIsCorrect(null);
    setImageError(false);
  }, [currentIndex, images.length, navigate, sessionId]);

  const handleFinish = () => navigate(`/results/${sessionId}`);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "4" && !revealed) {
        handleGradeSelect(parseInt(e.key));
      }
      if (e.key === "Enter") {
        if (!revealed && selectedGrade !== null) handleReveal();
        else if (revealed) handleNext();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleGradeSelect, handleReveal, handleNext, revealed, selectedGrade]);

  if (!sessionId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Sesión inválida. <button className="text-primary underline" onClick={() => navigate("/")}>Volver al inicio</button></p>
      </div>
    );
  }

  if (imagesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3">
        <Loader2 className="animate-spin text-primary" size={24} />
        <span className="text-muted-foreground">Cargando imágenes...</span>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">📁</span>
          </div>
          <h2 className="text-xl font-bold mb-2">No se encontraron imágenes</h2>
          <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
            Extrae el dataset ACNE04 y copia las imágenes a las carpetas correspondientes:
            <br /><code className="text-xs bg-muted px-1.5 py-0.5 rounded mt-2 inline-block">uploads/acne/grade_0/ … grade_4/</code>
          </p>
          <Button variant="outline" onClick={() => navigate("/")}>
            <ChevronLeft size={16} className="mr-1" /> Volver al inicio
          </Button>
        </div>
      </div>
    );
  }

  const totalAnswered = (session as any)?.totalAnswered ?? 0;
  const totalCorrect = (session as any)?.totalCorrect ?? 0;
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const progress = images.length > 0 ? ((currentIndex) / images.length) * 100 : 0;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-4 md:px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-1.5 rounded-lg hover:bg-accent transition-colors" aria-label="Volver">
            <ChevronLeft size={18} />
          </button>
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
              <rect width="32" height="32" rx="8" fill="hsl(var(--primary))" />
              <circle cx="16" cy="16" r="7" stroke="white" strokeWidth="2" fill="none" />
              <circle cx="16" cy="16" r="3" fill="white" />
            </svg>
            <span className="font-semibold text-sm hidden sm:inline">IGA Trainer</span>
          </div>
        </div>

        {/* Stats bar */}
        <div className="flex items-center gap-4 text-sm">
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground">{currentIndex}</span>/{images.length}
          </span>
          <span className="text-muted-foreground hidden sm:inline">
            Precisión: <span className="font-semibold text-foreground">{accuracy}%</span>
          </span>
          <button onClick={toggleTheme} className="p-1.5 rounded-lg hover:bg-accent transition-colors">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-muted">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col lg:flex-row gap-0 overflow-hidden">

        {/* Image panel */}
        <div className="flex-1 flex items-center justify-center p-4 md:p-8 bg-muted/20">
          <div className="relative w-full max-w-lg">
            {/* Case label */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground font-medium">
                Caso #{currentIndex + 1}
              </span>
              {revealed && (
                <div className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1 rounded-full ${
                  isCorrect
                    ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                    : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                }`}>
                  {isCorrect ? <CheckCircle size={14} /> : <XCircle size={14} />}
                  {isCorrect ? "Correcto" : "Incorrecto"}
                </div>
              )}
            </div>

            {/* Image */}
            <div className="rounded-2xl overflow-hidden border border-border shadow-lg bg-card aspect-square flex items-center justify-center">
              {imageError ? (
                <div className="text-center p-8">
                  <span className="text-4xl block mb-3">🖼️</span>
                  <p className="text-sm text-muted-foreground">{currentImage?.filename}</p>
                  <p className="text-xs text-muted-foreground mt-1">Imagen no disponible</p>
                </div>
              ) : (
                <img
                  key={currentImage?.path}
                  src={currentImage?.path}
                  alt={`Caso de acné #${currentIndex + 1}`}
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                  data-testid="acne-image"
                />
              )}
            </div>

            {/* Reveal feedback */}
            {revealed && (
              <div className={`mt-4 rounded-xl border p-4 ${
                isCorrect
                  ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                  : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-semibold text-sm">
                    {isCorrect ? "✓ Respuesta correcta" : `✗ Respuesta incorrecta — La respuesta es Grado ${currentImage?.grade}`}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-medium">FDA: </span>
                  {FDA_DESCRIPTIONS[currentImage?.grade ?? 0]}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Grading panel */}
        <div className="w-full lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-border flex flex-col p-4 md:p-6 gap-4">
          <div>
            <h2 className="font-semibold text-base mb-1">¿Qué grado IGA asignas?</h2>
            <p className="text-xs text-muted-foreground">Usa las teclas 0–4 o haz clic. Presiona Enter para confirmar.</p>
          </div>

          {/* Grade buttons */}
          <div className="flex flex-col gap-2">
            {IGA_GRADES.map(({ grade, label, shortDesc, borderClass, textClass }) => {
              const isSelected = selectedGrade === grade;
              const isCorrectGrade = revealed && currentImage?.grade === grade;
              const isWrongSelected = revealed && selectedGrade === grade && !isCorrect;

              let buttonClass = "w-full text-left px-4 py-3 rounded-xl border-2 transition-all duration-150 ";

              if (revealed) {
                if (isCorrectGrade) {
                  buttonClass += "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 ";
                } else if (isWrongSelected) {
                  buttonClass += "border-red-400 bg-red-50 dark:bg-red-950/40 ";
                } else {
                  buttonClass += "border-border bg-card opacity-50 ";
                }
              } else {
                if (isSelected) {
                  buttonClass += `${borderClass} ring-2 ring-offset-1 ring-primary/30 `;
                } else {
                  buttonClass += "border-border bg-card hover:border-primary/50 hover:bg-accent/50 cursor-pointer ";
                }
              }

              return (
                <button
                  key={grade}
                  className={buttonClass}
                  onClick={() => handleGradeSelect(grade)}
                  disabled={revealed}
                  data-testid={`grade-btn-${grade}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className={`font-semibold text-sm ${isSelected && !revealed ? textClass : ""} ${isCorrectGrade && revealed ? "text-emerald-700 dark:text-emerald-300" : ""} ${isWrongSelected ? "text-red-700 dark:text-red-300" : ""}`}>
                        {label}
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5">{shortDesc}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {isCorrectGrade && revealed && <CheckCircle size={16} className="text-emerald-500" />}
                      {isWrongSelected && <XCircle size={16} className="text-red-500" />}
                      <kbd className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">{grade}</kbd>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Action buttons */}
          <div className="mt-auto flex flex-col gap-2">
            {!revealed ? (
              <Button
                onClick={handleReveal}
                disabled={selectedGrade === null || submitAnswer.isPending}
                className="w-full"
                data-testid="btn-reveal"
              >
                {submitAnswer.isPending ? (
                  <><Loader2 size={16} className="mr-2 animate-spin" /> Evaluando...</>
                ) : (
                  <><CheckCircle size={16} className="mr-2" /> Verificar respuesta</>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                className="w-full"
                data-testid="btn-next"
              >
                {currentIndex + 1 >= images.length ? (
                  <><BarChart3 size={16} className="mr-2" /> Ver resultados finales</>
                ) : (
                  <><ArrowRight size={16} className="mr-2" /> Siguiente imagen</>
                )}
              </Button>
            )}

            <Button variant="outline" onClick={handleFinish} className="w-full text-sm" data-testid="btn-finish">
              <BarChart3 size={14} className="mr-1.5" /> Finalizar y ver estadísticas
            </Button>
          </div>

          {/* Mini stats */}
          {totalAnswered > 0 && (
            <div className="border border-border rounded-xl p-3 bg-card">
              <p className="text-xs text-muted-foreground mb-2 font-medium">Sesión actual</p>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Respondidas</span>
                <span className="font-semibold">{totalAnswered}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Correctas</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{totalCorrect}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Precisión</span>
                <span className="font-semibold">{accuracy}%</span>
              </div>
              <Progress value={accuracy} className="mt-2 h-1.5" />
            </div>
          )}
        </div>
      </div>

      <PerplexityAttribution />
    </div>
  );
}

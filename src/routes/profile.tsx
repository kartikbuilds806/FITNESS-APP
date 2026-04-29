import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { calcDailyCalories, calcDailyProtein, type Goal } from "@/lib/protein";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save, LogOut } from "lucide-react";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

type Form = {
  full_name: string;
  age: number;
  sex: string;
  current_weight: number;
  target_weight: number;
  height: number;
  training_goal: Goal;
  workout_days: number;
  workout_duration: string;
  workout_types: string[];
  workout_time: string;
  protein_preferences: string[];
  daily_budget: number;
  max_cook_time: string;
  meals_per_day: number;
  dietary_restrictions: string[];
};

const GOALS: Goal[] = ["Stay Fit", "Build Muscle", "Bulking", "Lose Weight"];
const WORKOUT_TYPES = ["Weight Training", "Cardio", "HIIT", "Yoga", "Calisthenics", "Mixed"];
const WORKOUT_TIMES = ["Morning", "Afternoon", "Evening", "Night"];
const DURATIONS = ["30 min", "45 min", "60 min", "90 min+"];
const PROTEIN_PREFS = [
  { v: "Plant-Based", e: "🌱" }, { v: "Eggs", e: "🥚" },
  { v: "Fish & Seafood", e: "🐟" }, { v: "Chicken", e: "🍗" },
  { v: "Red Meat", e: "🥩" }, { v: "Dairy", e: "🥛" },
  { v: "Grains & Legumes", e: "🌾" },
];
const COOK_TIMES = ["Under 10 min", "10–20 min", "20–40 min", "40+ min"];
const RESTRICTIONS = ["None", "Gluten-Free", "Lactose-Intolerant", "Diabetic"];

function ProfilePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [form, setForm] = useState<Form>({
    full_name: "",
    age: 25,
    sex: "Male",
    current_weight: 70,
    target_weight: 75,
    height: 175,
    training_goal: "Build Muscle",
    workout_days: 4,
    workout_duration: "60 min",
    workout_types: ["Weight Training"],
    workout_time: "Evening",
    protein_preferences: ["Eggs", "Chicken", "Dairy"],
    daily_budget: 200,
    max_cook_time: "20–40 min",
    meals_per_day: 4,
    dietary_restrictions: ["None"],
  });

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate({ to: "/auth" }); return; }
      setUserId(session.user.id);
      setEmail(session.user.email || "");

      const { data: profile } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
      if (profile) {
        setForm({
          full_name: profile.full_name || "",
          age: profile.age || 25,
          sex: profile.sex || "Male",
          current_weight: profile.current_weight || 70,
          target_weight: profile.target_weight || 75,
          height: profile.height || 175,
          training_goal: (profile.training_goal as Goal) || "Build Muscle",
          workout_days: profile.workout_days || 4,
          workout_duration: profile.workout_duration || "60 min",
          workout_types: profile.workout_types || ["Weight Training"],
          workout_time: profile.workout_time || "Evening",
          protein_preferences: profile.protein_preferences || ["Eggs", "Chicken", "Dairy"],
          daily_budget: profile.daily_budget || 200,
          max_cook_time: profile.max_cook_time || "20–40 min",
          meals_per_day: profile.meals_per_day || 4,
          dietary_restrictions: profile.dietary_restrictions || ["None"],
        });
      }
      setLoading(false);
    }
    load();
  }, [navigate]);

  const update = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const toggleArr = (k: "workout_types" | "protein_preferences" | "dietary_restrictions", val: string) => {
    setForm((f) => {
      const arr = f[k];
      return { ...f, [k]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] };
    });
  };

  const submit = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const dailyProtein = calcDailyProtein(form.current_weight, form.training_goal);
      const dailyCalories = calcDailyCalories(form.current_weight, form.training_goal);
      const proteinPerMeal = Math.round(dailyProtein / form.meals_per_day);

      const { error } = await supabase.from("profiles").update({
        full_name: form.full_name,
        age: form.age,
        sex: form.sex,
        current_weight: form.current_weight,
        target_weight: form.target_weight,
        height: form.height,
        training_goal: form.training_goal,
        workout_days: form.workout_days,
        workout_duration: form.workout_duration,
        workout_types: form.workout_types,
        workout_time: form.workout_time,
        protein_preferences: form.protein_preferences,
        daily_budget: form.daily_budget,
        max_cook_time: form.max_cook_time,
        meals_per_day: form.meals_per_day,
        dietary_restrictions: form.dietary_restrictions,
        daily_protein_target: dailyProtein,
        daily_calorie_target: dailyCalories,
        protein_per_meal: proteinPerMeal,
      }).eq("id", userId);
      if (error) throw error;
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/dashboard" })} className="text-muted-foreground -ml-2">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
          <h1 className="text-lg font-bold">Profile</h1>
          <Button variant="ghost" size="sm" onClick={signOut} className="text-muted-foreground -mr-2">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 p-4 pb-32">
        {/* Targets */}
        <Card className="border-primary/50 bg-primary/5 p-6">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-primary">Auto-Calculated Targets</p>
          <div className="flex justify-between text-center">
            <div>
              <p className="text-2xl font-bold text-primary">{calcDailyProtein(form.current_weight, form.training_goal)}g</p>
              <p className="text-xs text-muted-foreground">Protein/day</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-primary">{calcDailyCalories(form.current_weight, form.training_goal)}</p>
              <p className="text-xs text-muted-foreground">Calories/day</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-primary">{Math.round(calcDailyProtein(form.current_weight, form.training_goal) / form.meals_per_day)}g</p>
              <p className="text-xs text-muted-foreground">Per meal</p>
            </div>
          </div>
        </Card>

        {/* Account */}
        <Card className="border-border bg-card p-6 space-y-4">
          <h2 className="text-lg font-bold">Account</h2>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={email} disabled className="bg-muted/50 text-muted-foreground cursor-not-allowed" />
          </div>
          <div className="space-y-2">
            <Label>Full name</Label>
            <Input value={form.full_name} onChange={(e) => update("full_name", e.target.value)} />
          </div>
        </Card>

        {/* Body */}
        <Card className="border-border bg-card p-6 space-y-4">
          <h2 className="text-lg font-bold">Body</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Age</Label>
              <Input type="number" value={form.age} onChange={(e) => update("age", +e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Sex</Label>
              <select value={form.sex} onChange={(e) => update("sex", e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option>Male</option><option>Female</option><option>Prefer not to say</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Current weight (kg)</Label>
              <Input type="number" value={form.current_weight} onChange={(e) => update("current_weight", +e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Target weight (kg)</Label>
              <Input type="number" value={form.target_weight} onChange={(e) => update("target_weight", +e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Height (cm)</Label>
            <Input type="number" value={form.height} onChange={(e) => update("height", +e.target.value)} />
          </div>
        </Card>

        {/* Training goal */}
        <Card className="border-border bg-card p-6 space-y-4">
          <h2 className="text-lg font-bold">Training goal</h2>
          <div className="grid grid-cols-2 gap-3">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => update("training_goal", g)}
                className={`rounded-md border py-3 text-sm font-medium transition ${form.training_goal === g ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/50 hover:bg-muted"}`}
              >
                {g}
              </button>
            ))}
          </div>
        </Card>

        {/* Workouts */}
        <Card className="border-border bg-card p-6 space-y-6">
          <h2 className="text-lg font-bold">Workouts</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Days per week</Label>
              <span className="text-xl font-bold text-primary">{form.workout_days}</span>
            </div>
            <Slider value={[form.workout_days]} min={1} max={7} step={1} onValueChange={(v) => update("workout_days", v[0])} />
          </div>
          <div className="space-y-2">
            <Label>Duration</Label>
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map((d) => (
                <button key={d} type="button" onClick={() => update("workout_duration", d)} className={`rounded-md border py-2 text-xs transition ${form.workout_duration === d ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/50 hover:bg-muted"}`}>{d}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Types</Label>
            <div className="flex flex-wrap gap-2">
              {WORKOUT_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => toggleArr("workout_types", t)} className={`rounded-full border px-3 py-1.5 text-xs transition ${form.workout_types.includes(t) ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/50 hover:bg-muted"}`}>{t}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Time of day</Label>
            <div className="grid grid-cols-4 gap-2">
              {WORKOUT_TIMES.map((t) => (
                <button key={t} type="button" onClick={() => update("workout_time", t)} className={`rounded-md border py-2 text-xs transition ${form.workout_time === t ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/50 hover:bg-muted"}`}>{t}</button>
              ))}
            </div>
          </div>
        </Card>

        {/* Nutrition preferences */}
        <Card className="border-border bg-card p-6 space-y-6">
          <h2 className="text-lg font-bold">Nutrition preferences</h2>
          <div className="space-y-3">
            <Label>Protein sources</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {PROTEIN_PREFS.map((p) => (
                <button key={p.v} type="button" onClick={() => toggleArr("protein_preferences", p.v)} className={`flex items-center gap-3 rounded-md border p-3 text-sm text-left transition ${form.protein_preferences.includes(p.v) ? "border-primary bg-primary/10" : "border-border bg-muted/50 hover:bg-muted"}`}>
                  <span className="text-xl">{p.e}</span>
                  <span className="font-medium">{p.v}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Daily budget (₹)</Label>
            <Input type="number" value={form.daily_budget} onChange={(e) => update("daily_budget", +e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Max cook time</Label>
            <div className="grid grid-cols-2 gap-2">
              {COOK_TIMES.map((c) => (
                <button key={c} type="button" onClick={() => update("max_cook_time", c)} className={`rounded-md border py-2 text-sm transition ${form.max_cook_time === c ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/50 hover:bg-muted"}`}>{c}</button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Meals per day</Label>
              <span className="text-xl font-bold text-primary">{form.meals_per_day}</span>
            </div>
            <Slider value={[form.meals_per_day]} min={2} max={6} step={1} onValueChange={(v) => update("meals_per_day", v[0])} />
          </div>
          <div className="space-y-2">
            <Label>Dietary restrictions</Label>
            <div className="flex flex-wrap gap-2">
              {RESTRICTIONS.map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-sm transition hover:bg-muted">
                  <Checkbox checked={form.dietary_restrictions.includes(r)} onCheckedChange={() => toggleArr("dietary_restrictions", r)} className="rounded-full data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground" />
                  {r}
                </label>
              ))}
            </div>
          </div>
        </Card>
      </main>

      {/* Sticky Save Button */}
      <div className="fixed bottom-0 left-0 right-0 z-10 border-t border-border bg-background p-4 backdrop-blur">
        <div className="mx-auto max-w-4xl">
          <Button onClick={submit} disabled={saving} className="w-full bg-primary py-6 text-lg font-semibold text-primary-foreground hover:opacity-90">
            {saving ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

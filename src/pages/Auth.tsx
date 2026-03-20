import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { Eye, EyeOff, AlertTriangle } from "lucide-react";

function mapAuthError(error: { message: string; status?: number }): string {
  const msg = error.message.toLowerCase();
  if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
    return "E-Mail oder Passwort ist falsch.";
  }
  if (msg.includes("email not confirmed") || msg.includes("email_not_confirmed")) {
    return "Bitte bestätige zuerst deine E-Mail-Adresse.";
  }
  if (msg.includes("too many requests") || msg.includes("rate limit")) {
    return "Zu viele Versuche. Bitte warte einen Moment.";
  }
  if (msg.includes("user already registered")) {
    return "Ein Konto mit dieser E-Mail existiert bereits.";
  }
  return error.message;
}

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [resetSent, setResetSent] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isReady } = useAuth();

  useEffect(() => {
    if (isReady && user) navigate("/", { replace: true });
  }, [user, isReady, navigate]);

  const handlePasswordKeyEvent = (e: React.KeyboardEvent) => {
    setCapsLock(e.getModifierState("CapsLock"));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      toast({ title: "Fehler", description: "Bitte gib eine gültige E-Mail ein.", variant: "destructive" });
      setLoading(false);
      return;
    }

    if (showReset) {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setLoading(false);
      if (error) {
        toast({ title: "Fehler", description: mapAuthError(error), variant: "destructive" });
      } else {
        setResetSent(true);
        toast({ title: "E-Mail gesendet", description: "Prüfe dein Postfach für den Reset-Link." });
      }
      return;
    }

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      setLoading(false);
      if (error) {
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);
        toast({ title: "Login fehlgeschlagen", description: mapAuthError(error), variant: "destructive" });
      } else {
        setFailedAttempts(0);
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setLoading(false);
      if (error) {
        if (error.message.includes("User already registered")) {
          setIsLogin(true);
          toast({ title: "Konto existiert bereits", description: 'Bitte melde dich an oder nutze "Passwort vergessen?"', variant: "destructive" });
        } else {
          toast({ title: "Registrierung fehlgeschlagen", description: mapAuthError(error), variant: "destructive" });
        }
      } else {
        toast({ title: "Konto erstellt", description: "Du kannst dich jetzt einloggen." });
        setIsLogin(true);
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-display tracking-tight text-primary">
            CoachIQ
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {showReset
              ? "Passwort zurücksetzen"
              : isLogin
                ? "Melde dich an, um fortzufahren"
              : "Erstelle dein Konto"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resetSent && showReset ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                Ein Reset-Link wurde an <strong>{email.trim().toLowerCase()}</strong> gesendet.
                Prüfe auch deinen Spam-Ordner.
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => { setShowReset(false); setResetSent(false); }}
              >
                Zurück zum Login
              </Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">E-Mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="deine@email.de"
                    required
                  />
                </div>
                {!showReset && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Passwort</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={handlePasswordKeyEvent}
                        onKeyUp={handlePasswordKeyEvent}
                        placeholder="••••••••"
                        required
                        minLength={6}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {capsLock && (
                      <p className="text-xs text-warning flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Feststelltaste ist aktiv
                      </p>
                    )}
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? "Laden..."
                    : showReset
                    ? "Reset-Link senden"
                    : isLogin
                    ? "Anmelden"
                    : "Registrieren"}
                </Button>
              </form>

              {/* Prominent reset hint after 3+ failed attempts */}
              {isLogin && failedAttempts >= 3 && !showReset && (
                <div className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-center">
                  <p className="text-sm text-destructive">
                    Mehrere fehlgeschlagene Versuche.{" "}
                    <button
                      type="button"
                      onClick={() => { setShowReset(true); setFailedAttempts(0); }}
                      className="underline font-medium hover:text-destructive/80"
                    >
                      Passwort zurücksetzen?
                    </button>
                  </p>
                </div>
              )}

              <div className="mt-4 text-center text-sm text-muted-foreground space-y-2">
                {!showReset && (
                  <button
                    type="button"
                    onClick={() => setShowReset(true)}
                    className="block w-full hover:text-primary transition-colors"
                  >
                    Passwort vergessen?
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowReset(false);
                    setResetSent(false);
                    setIsLogin(!isLogin);
                  }}
                  className="block w-full hover:text-primary transition-colors"
                >
                  {showReset
                    ? "Zurück zum Login"
                    : isLogin
                    ? "Noch kein Konto? Registrieren"
                    : "Bereits registriert? Anmelden"}
                </button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

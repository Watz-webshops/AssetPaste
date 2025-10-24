import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Building2, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export function OAuthStart() {
  const handleConnect = () => {
    window.location.href = "/api/auth/exact";
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 rounded-full bg-primary/10 p-4 w-fit">
            <Building2 className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Connect to Exact Online</CardTitle>
          <CardDescription>
            Authorize this application to access your Exact Online division and monitor OGM mismatches
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            className="w-full" 
            size="lg" 
            onClick={handleConnect}
            data-testid="button-connect-exact"
          >
            Connect to Exact Online
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-4">
            You will be redirected to Exact Online to authorize this application
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function OAuthCallback() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const error = params.get("error");

    if (error) {
      setLocation("/oauth/error");
      return;
    }

    if (code) {
      // The backend will handle the token exchange
      // We just show a loading state and redirect
      setTimeout(() => {
        setLocation("/oauth/success");
      }, 2000);
    }
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
          <h3 className="text-xl font-medium mb-2">Connecting to Exact Online</h3>
          <p className="text-muted-foreground text-center">
            Please wait while we complete the authorization...
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function OAuthSuccess() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => {
      setLocation("/");
    }, 3000);
    return () => clearTimeout(timer);
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="rounded-full bg-green-100 dark:bg-green-900/20 p-4 mb-4">
            <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
          </div>
          <h3 className="text-xl font-medium mb-2">Successfully Connected!</h3>
          <p className="text-muted-foreground text-center mb-6">
            Your Exact Online account has been connected. Redirecting to dashboard...
          </p>
          <Button onClick={() => setLocation("/")} data-testid="button-go-dashboard">
            Go to Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function OAuthError() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="rounded-full bg-destructive/10 p-4 mb-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
          </div>
          <h3 className="text-xl font-medium mb-2">Connection Failed</h3>
          <p className="text-muted-foreground text-center mb-6">
            Unable to connect to Exact Online. Please try again or contact support if the problem persists.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.location.href = "/"} data-testid="button-back-home">
              Back to Home
            </Button>
            <Button onClick={() => window.location.href = "/oauth/start"} data-testid="button-retry">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

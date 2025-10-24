import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/Dashboard";
import MismatchDetail from "@/pages/MismatchDetail";
import Admin from "@/pages/Admin";
import { OAuthStart, OAuthCallback, OAuthSuccess, OAuthError } from "@/pages/OAuth";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/mismatch/:id" component={MismatchDetail} />
      <Route path="/admin" component={Admin} />
      <Route path="/oauth/start" component={OAuthStart} />
      <Route path="/oauth/callback" component={OAuthCallback} />
      <Route path="/oauth/success" component={OAuthSuccess} />
      <Route path="/oauth/error" component={OAuthError} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

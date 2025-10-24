import { Building2, Webhook } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Header() {
  const division = import.meta.env.VITE_EXACT_DIVISION || "Division";

  return (
    <header className="sticky top-0 z-50 border-b bg-background">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 hover-elevate active-elevate-2 rounded-md px-3 py-2 -ml-3" data-testid="link-home">
            <Building2 className="h-6 w-6 text-primary" />
            <div className="flex flex-col">
              <span className="text-lg font-semibold">OGM Monitor</span>
              <span className="text-xs text-muted-foreground">Exact Online</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="hidden sm:flex" data-testid="badge-division">
              <Building2 className="h-3 w-3 mr-1" />
              Div: {division}
            </Badge>
            <Link href="/admin">
              <a>
                <Button variant="ghost" size="sm" data-testid="button-admin">
                  <Webhook className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Admin</span>
                </Button>
              </a>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

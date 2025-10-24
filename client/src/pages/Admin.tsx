import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Webhook, CheckCircle2, XCircle, RefreshCw, Activity } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface WebhookStatus {
  connected: boolean;
  lastEvent?: string;
  subscriptionId?: string;
  division?: number;
}

export default function Admin() {
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<WebhookStatus>({
    queryKey: ["/api/admin/webhook/status"],
  });

  const subscribeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/webhook/subscribe", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/webhook/status"] });
      toast({
        title: "Webhook Subscribed",
        description: "Successfully subscribed to Exact Online webhooks.",
      });
    },
    onError: () => {
      toast({
        title: "Subscription Failed",
        description: "Failed to subscribe to webhooks. Please check your credentials.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold">Administration</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage webhook subscriptions and integration settings
          </p>
        </div>

        {/* Webhook Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Webhook className="h-5 w-5" />
                    Webhook Status
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Real-time transaction monitoring
                  </CardDescription>
                </div>
                {isLoading ? (
                  <Skeleton className="h-6 w-24" />
                ) : (
                  <Badge 
                    variant={status?.connected ? "default" : "secondary"}
                    className="gap-1"
                    data-testid="badge-webhook-status"
                  >
                    {status?.connected ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        Connected
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3" />
                        Disconnected
                      </>
                    )}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-10 w-full" />
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Last Event Received</span>
                      <span className="font-medium" data-testid="text-last-event">
                        {formatDate(status?.lastEvent)}
                      </span>
                    </div>
                    {status?.subscriptionId && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subscription ID</span>
                        <span className="font-mono text-xs" data-testid="text-subscription-id">
                          {status.subscriptionId}
                        </span>
                      </div>
                    )}
                    {status?.division && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Monitoring Division</span>
                        <span className="font-medium">{status.division}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="pt-4">
                    <Button
                      className="w-full"
                      onClick={() => subscribeMutation.mutate()}
                      disabled={subscribeMutation.isPending || status?.connected}
                      data-testid="button-subscribe"
                    >
                      <RefreshCw className={`h-4 w-4 mr-2 ${subscribeMutation.isPending ? 'animate-spin' : ''}`} />
                      {status?.connected ? "Subscription Active" : "Subscribe to Webhooks"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Connection Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Integration Details
              </CardTitle>
              <CardDescription className="mt-1">
                Exact Online connection information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Callback URL</div>
                  <div className="font-mono text-xs bg-muted p-2 rounded-md break-all">
                    {window.location.origin}/api/webhooks/exact
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Webhook Topic</div>
                  <div className="font-mono text-sm">FinancialTransactionLines</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Security</div>
                  <div className="text-sm">HMAC-SHA256 validation enabled</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Help Section */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Setup Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <strong>1. Register your application</strong>
              <p className="text-muted-foreground mt-1">
                Register this application in the Exact Online App Center with your callback URL
              </p>
            </div>
            <div>
              <strong>2. Configure secrets</strong>
              <p className="text-muted-foreground mt-1">
                Add EXACT_CLIENT_ID, EXACT_CLIENT_SECRET, EXACT_WEBHOOK_SECRET, and EXACT_DIVISION to your environment
              </p>
            </div>
            <div>
              <strong>3. Authenticate</strong>
              <p className="text-muted-foreground mt-1">
                Complete the OAuth flow to authorize the application
              </p>
            </div>
            <div>
              <strong>4. Subscribe to webhooks</strong>
              <p className="text-muted-foreground mt-1">
                Click the "Subscribe to Webhooks" button above to start receiving real-time updates
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

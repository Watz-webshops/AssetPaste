import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { OgmMismatch } from "@shared/schema";
import { Header } from "@/components/layout/Header";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CheckCircle2, Download, AlertCircle } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function MismatchDetail() {
  const [, params] = useRoute("/mismatch/:id");
  const mismatchId = params?.id;
  const { toast } = useToast();

  const { data: mismatch, isLoading } = useQuery<OgmMismatch>({
    queryKey: ["/api/mismatches", mismatchId],
    enabled: !!mismatchId,
  });

  const resolveMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("PATCH", `/api/mismatches/${mismatchId}/resolve`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mismatches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/mismatches", mismatchId] });
      toast({
        title: "Mismatch Resolved",
        description: "The mismatch has been marked as resolved.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to resolve mismatch. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatAmount = (amount: string | number | null, currency?: string | null) => {
    if (!amount) return "-";
    return `${currency || "EUR"} ${Number(amount).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const highlightDifference = (expected: string | null, found: string | null) => {
    if (!expected && !found) return { expected: "-", found: "-" };
    if (!expected) return { expected: "-", found: found || "-" };
    if (!found) return { expected: expected || "-", found: "-" };

    const exp = expected.replace(/\s/g, "").toUpperCase();
    const fnd = found.replace(/\s/g, "").toUpperCase();

    return {
      expected: expected,
      found: found,
      isDifferent: exp !== fnd,
    };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-48 mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="p-6 space-y-4">
                <Skeleton className="h-6 w-32 mb-4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </Card>
            <Card>
              <div className="p-6 space-y-4">
                <Skeleton className="h-6 w-32 mb-4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  if (!mismatch) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-xl font-medium mb-2">Mismatch Not Found</h3>
              <p className="text-muted-foreground mb-6">
                The requested mismatch could not be found.
              </p>
              <Link href="/">
                <Button variant="default" data-testid="button-back-home">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const ogmComparison = highlightDifference(mismatch.ogmExpected, mismatch.ogmFound);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <Link href="/">
            <a className="hover:text-foreground" data-testid="link-breadcrumb-home">Dashboard</a>
          </Link>
          <span>/</span>
          <span className="text-foreground">Mismatch #{mismatch.id}</span>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-semibold">
                  Invoice {mismatch.invoiceNumber || "Unknown"}
                </h1>
                <StatusBadge resolved={mismatch.resolved} testId="badge-status" />
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Detected on {formatDate(mismatch.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {!mismatch.resolved && (
              <Button
                variant="default"
                onClick={() => resolveMutation.mutate()}
                disabled={resolveMutation.isPending}
                data-testid="button-resolve"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Mark as Resolved
              </Button>
            )}
            <Button variant="outline" data-testid="button-export-single">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Comparison Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Invoice Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Invoice Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Invoice Number</div>
                <div className="font-medium" data-testid="text-invoice-number">
                  {mismatch.invoiceNumber || "-"}
                </div>
              </div>
              <Separator />
              <div>
                <div className="text-sm text-muted-foreground mb-1">Debtor</div>
                <div className="font-medium" data-testid="text-debtor-name">
                  {mismatch.debtorName || "-"}
                </div>
                {mismatch.debtorId && (
                  <div className="text-xs text-muted-foreground font-mono mt-1">
                    ID: {mismatch.debtorId}
                  </div>
                )}
              </div>
              <Separator />
              <div>
                <div className="text-sm text-muted-foreground mb-1">Amount</div>
                <div className="font-mono text-lg" data-testid="text-amount">
                  {formatAmount(mismatch.amountFc, mismatch.currency)}
                </div>
              </div>
              <Separator />
              <div>
                <div className="text-sm text-muted-foreground mb-1">Expected OGM</div>
                <div 
                  className={`font-mono text-lg ${ogmComparison.isDifferent ? 'text-destructive' : ''}`}
                  data-testid="text-ogm-expected"
                >
                  {ogmComparison.expected}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Payment Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Transaction Line ID</div>
                <div className="font-mono text-sm break-all" data-testid="text-txn-id">
                  {mismatch.txnLineId}
                </div>
              </div>
              <Separator />
              <div>
                <div className="text-sm text-muted-foreground mb-1">Found OGM</div>
                <div 
                  className={`font-mono text-lg ${ogmComparison.isDifferent ? 'text-destructive' : ''}`}
                  data-testid="text-ogm-found"
                >
                  {ogmComparison.found}
                </div>
              </div>
              <Separator />
              <div>
                <div className="text-sm text-muted-foreground mb-1">Mismatch Reason</div>
                <div className="font-medium" data-testid="text-reason">
                  {mismatch.reason?.replace(/_/g, " ") || "-"}
                </div>
              </div>
              <Separator />
              <div>
                <div className="text-sm text-muted-foreground mb-1">Division</div>
                <div className="font-medium">{mismatch.division}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* OGM Comparison Highlight */}
        {ogmComparison.isDifferent && (
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-lg font-medium flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-destructive" />
                OGM Mismatch Detected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-md bg-destructive/5">
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-2">
                    Expected (from Invoice)
                  </div>
                  <div className="font-mono text-lg font-semibold text-destructive">
                    {ogmComparison.expected}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-2">
                    Found (from Payment)
                  </div>
                  <div className="font-mono text-lg font-semibold text-destructive">
                    {ogmComparison.found}
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                The payment reference (OGM) used in the bank transaction does not match the expected reference from the invoice. This may require manual reconciliation.
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

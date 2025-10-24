import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { OgmMismatch } from "@shared/schema";
import { Header } from "@/components/layout/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { FilterPanel, FilterValues } from "@/components/dashboard/FilterPanel";
import { MismatchTable } from "@/components/dashboard/MismatchTable";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2, FileText, TrendingUp, Download, RefreshCw } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Dashboard() {
  const [filters, setFilters] = useState<FilterValues>({
    search: "",
    status: "all",
    dateFrom: "",
    dateTo: "",
  });

  const [activeTab, setActiveTab] = useState<string>("all");

  const { data: mismatches, isLoading, refetch, isFetching } = useQuery<OgmMismatch[]>({
    queryKey: ["/api/mismatches"],
  });

  // Filter mismatches based on current filters and tab
  const filteredMismatches = useMemo(() => {
    if (!mismatches) return [];
    
    return mismatches.filter((mismatch) => {
      // Tab filter
      if (activeTab === "pending" && mismatch.resolved) return false;
      if (activeTab === "resolved" && !mismatch.resolved) return false;

      // Search filter
      if (filters.search) {
        const search = filters.search.toLowerCase();
        const matchesInvoice = mismatch.invoiceNumber?.toString().toLowerCase().includes(search);
        const matchesDebtor = mismatch.debtorName?.toLowerCase().includes(search);
        const matchesOgmExpected = mismatch.ogmExpected?.toLowerCase().includes(search);
        const matchesOgmFound = mismatch.ogmFound?.toLowerCase().includes(search);
        
        if (!matchesInvoice && !matchesDebtor && !matchesOgmExpected && !matchesOgmFound) {
          return false;
        }
      }

      // Status filter (additional to tab)
      if (filters.status === "pending" && mismatch.resolved) return false;
      if (filters.status === "resolved" && !mismatch.resolved) return false;

      // Date filters
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom);
        if (new Date(mismatch.createdAt) < fromDate) return false;
      }
      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo);
        toDate.setHours(23, 59, 59, 999);
        if (new Date(mismatch.createdAt) > toDate) return false;
      }

      return true;
    });
  }, [mismatches, filters, activeTab]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!mismatches) return { total: 0, pending: 0, resolved: 0, today: 0 };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
      total: mismatches.length,
      pending: mismatches.filter((m) => !m.resolved).length,
      resolved: mismatches.filter((m) => m.resolved).length,
      today: mismatches.filter((m) => {
        const mismatchDate = new Date(m.createdAt);
        mismatchDate.setHours(0, 0, 0, 0);
        return mismatchDate.getTime() === today.getTime();
      }).length,
    };
  }, [mismatches]);

  const handleClearFilters = () => {
    setFilters({
      search: "",
      status: "all",
      dateFrom: "",
      dateTo: "",
    });
  };

  const handleExportCSV = () => {
    if (!filteredMismatches.length) return;

    const headers = [
      "ID",
      "Invoice Number",
      "Debtor Name",
      "Amount",
      "Currency",
      "Expected OGM",
      "Found OGM",
      "Reason",
      "Status",
      "Created At",
    ];

    const rows = filteredMismatches.map((m) => [
      m.id,
      m.invoiceNumber || "",
      m.debtorName || "",
      m.amountFc || "",
      m.currency || "",
      m.ogmExpected || "",
      m.ogmFound || "",
      m.reason || "",
      m.resolved ? "Resolved" : "Pending",
      new Date(m.createdAt).toISOString(),
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ogm-mismatches-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold">OGM Mismatch Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Monitor payment reference discrepancies in real-time
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              data-testid="button-refresh"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleExportCSV}
              disabled={!filteredMismatches.length}
              data-testid="button-export"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <div className="p-6">
                  <Skeleton className="h-4 w-24 mb-4" />
                  <Skeleton className="h-8 w-16" />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              title="Total Mismatches"
              value={stats.total}
              icon={FileText}
              description="All time"
              testId="stat-total"
            />
            <StatCard
              title="Pending"
              value={stats.pending}
              icon={AlertTriangle}
              description="Requires attention"
              testId="stat-pending"
            />
            <StatCard
              title="Resolved"
              value={stats.resolved}
              icon={CheckCircle2}
              description="Successfully handled"
              testId="stat-resolved"
            />
            <StatCard
              title="Today"
              value={stats.today}
              icon={TrendingUp}
              description="Detected today"
              testId="stat-today"
            />
          </div>
        )}

        {/* Filters */}
        <div className="mb-6">
          <FilterPanel
            filters={filters}
            onFiltersChange={setFilters}
            onClear={handleClearFilters}
          />
        </div>

        {/* Tabs and Table */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4" data-testid="tabs-status">
            <TabsTrigger value="all" data-testid="tab-all">
              All Mismatches
            </TabsTrigger>
            <TabsTrigger value="pending" data-testid="tab-pending">
              Pending ({stats.pending})
            </TabsTrigger>
            <TabsTrigger value="resolved" data-testid="tab-resolved">
              Resolved ({stats.resolved})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            {isLoading ? (
              <Card>
                <div className="p-8 space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              </Card>
            ) : filteredMismatches.length === 0 ? (
              <EmptyState />
            ) : (
              <MismatchTable mismatches={filteredMismatches} />
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

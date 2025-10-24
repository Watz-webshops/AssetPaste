import { Link } from "wouter";
import { OgmMismatch } from "@shared/schema";
import { StatusBadge } from "./StatusBadge";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";

interface MismatchTableProps {
  mismatches: OgmMismatch[];
}

export function MismatchTable({ mismatches }: MismatchTableProps) {
  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount: string | number | null, currency?: string | null) => {
    if (!amount) return "-";
    return `${currency || "EUR"} ${Number(amount).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <Card>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Invoice</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Debtor</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Date</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Amount</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Expected OGM</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Found OGM</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Status</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide w-[80px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mismatches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  No mismatches found
                </TableCell>
              </TableRow>
            ) : (
              mismatches.map((mismatch) => (
                <TableRow 
                  key={mismatch.id} 
                  className="hover-elevate" 
                  data-testid={`row-mismatch-${mismatch.id}`}
                >
                  <TableCell className="font-medium" data-testid={`text-invoice-${mismatch.id}`}>
                    {mismatch.invoiceNumber || "-"}
                  </TableCell>
                  <TableCell data-testid={`text-debtor-${mismatch.id}`}>
                    {mismatch.debtorName || "-"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(mismatch.createdAt)}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {formatAmount(mismatch.amountFc, mismatch.currency)}
                  </TableCell>
                  <TableCell className="font-mono text-sm" data-testid={`text-ogm-expected-${mismatch.id}`}>
                    {mismatch.ogmExpected || "-"}
                  </TableCell>
                  <TableCell className="font-mono text-sm" data-testid={`text-ogm-found-${mismatch.id}`}>
                    {mismatch.ogmFound || "-"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge 
                      resolved={mismatch.resolved} 
                      testId={`badge-status-${mismatch.id}`} 
                    />
                  </TableCell>
                  <TableCell>
                    <Link href={`/mismatch/${mismatch.id}`}>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        data-testid={`button-view-${mismatch.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}

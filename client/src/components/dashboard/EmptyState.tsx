import { CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16">
        <div className="rounded-full bg-green-100 dark:bg-green-900/20 p-6 mb-4">
          <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
        </div>
        <h3 className="text-xl font-medium mb-2">No Mismatches Detected</h3>
        <p className="text-muted-foreground text-center max-w-md">
          All payment references match their corresponding invoices. The system is monitoring transactions in real-time.
        </p>
      </CardContent>
    </Card>
  );
}

import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle } from "lucide-react";

interface StatusBadgeProps {
  resolved: boolean;
  testId?: string;
}

export function StatusBadge({ resolved, testId }: StatusBadgeProps) {
  return (
    <Badge 
      variant={resolved ? "secondary" : "destructive"}
      className="gap-1"
      data-testid={testId}
    >
      {resolved ? (
        <>
          <CheckCircle2 className="h-3 w-3" />
          Resolved
        </>
      ) : (
        <>
          <AlertCircle className="h-3 w-3" />
          Pending
        </>
      )}
    </Badge>
  );
}

import { CircleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center"
    >
      <CircleAlert className="h-6 w-6 text-destructive" />
      <p className="text-sm">{message}</p>
      <Button variant="outline" onClick={onRetry} className="rounded-full">
        <RotateCcw className="h-4 w-4" /> Tentar novamente
      </Button>
    </div>
  );
}

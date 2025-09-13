import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
}

const statusConfig = {
  New: { className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  Qualified: { className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  Contacted: { className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  Visited: { className: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
  Negotiation: { className: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
  Converted: { className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200" },
  Dropped: { className: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.New;
  
  return (
    <span 
      className={cn(
        "px-2 py-1 rounded-full text-xs font-medium",
        config.className
      )}
      data-testid={`status-badge-${status.toLowerCase()}`}
    >
      {status}
    </span>
  );
}

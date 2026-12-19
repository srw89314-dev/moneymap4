import { api } from "@/lib/api";

export const netWorthSummaryQuery = {
  queryKey: ["net-worth", "summary"],
  queryFn: api.getNetWorthSummary,
} as const;

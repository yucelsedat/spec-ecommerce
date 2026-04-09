import { Badge } from "@/components/ui/Badge";

interface StockBadgeProps {
  stock: number;
}

export function StockBadge({ stock }: StockBadgeProps) {
  if (stock === 0) {
    return <Badge label="Out of Stock" variant="error" />;
  }
  if (stock <= 10) {
    return <Badge label="Low Stock" variant="warning" />;
  }
  return <Badge label="In Stock" variant="success" />;
}

interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
}

interface LowStockAlertProps {
  products: LowStockProduct[];
}

export function LowStockAlert({ products }: LowStockAlertProps) {
  if (products.length === 0) return null;

  return (
    <div className="rounded-lg border border-warning-200 bg-warning-50 p-4">
      <h2 className="mb-3 text-sm font-semibold text-warning-700">
        ⚠ Low Stock Warning ({products.length} product{products.length !== 1 ? "s" : ""})
      </h2>
      <ul className="space-y-1">
        {products.map((p) => (
          <li key={p.id} className="flex items-center justify-between text-sm">
            <span className="text-warning-700">{p.name}</span>
            <span className="rounded-full bg-warning-200 px-2 py-0.5 text-xs font-medium text-warning-700">
              {p.stock} left
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

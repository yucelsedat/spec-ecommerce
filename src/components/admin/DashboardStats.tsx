interface DashboardStatsProps {
  totalUsers: number;
  totalOrders: number;
  totalRevenue: string;
}

export function DashboardStats({ totalUsers, totalOrders, totalRevenue }: DashboardStatsProps) {
  const stats = [
    { label: "Total Users", value: totalUsers },
    { label: "Total Orders", value: totalOrders },
    { label: "Total Revenue", value: `$${totalRevenue}` },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {stats.map(({ label, value }) => (
        <div key={label} className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
        </div>
      ))}
    </div>
  );
}

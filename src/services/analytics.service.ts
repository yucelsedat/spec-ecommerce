import { prisma } from "@/lib/prisma";

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface LowStockProductDTO {
  id: string;
  name: string;
  stock: number;
}

export interface RecentOrder {
  id: string;
  userEmail: string;
  totalAmount: string;
  status: string;
  placedAt: string;
}

export interface DashboardStatsDTO {
  totalUsers: number;
  totalOrders: number;
  totalRevenue: string; // toFixed(2), CANCELLED orders excluded
  lowStockProducts: LowStockProductDTO[];
  recentOrders: RecentOrder[];
}

// ─── getDashboardStats ────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStatsDTO> {
  const [totalUsers, orderAgg, lowStockProducts, recentOrders] =
    await prisma.$transaction([
      prisma.user.count(),
      prisma.order.aggregate({
        where: { status: { not: "CANCELLED" } },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      prisma.product.findMany({
        where: { deletedAt: null, stock: { lte: 5 } },
        select: { id: true, name: true, stock: true },
        orderBy: { stock: "asc" },
        take: 20,
      }),
      prisma.order.findMany({
        take: 5,
        orderBy: { placedAt: "desc" },
        include: { user: { select: { email: true } } },
      }),
    ]);

  const totalRevenue = orderAgg._sum.totalAmount
    ? parseFloat(orderAgg._sum.totalAmount.toFixed(10)).toFixed(2)
    : "0.00";

  return {
    totalUsers,
    totalOrders: orderAgg._count._all,
    totalRevenue,
    lowStockProducts,
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      userEmail: o.user.email,
      totalAmount: parseFloat(o.totalAmount.toFixed(10)).toFixed(2),
      status: o.status,
      placedAt: o.placedAt.toISOString(),
    })),
  };
}

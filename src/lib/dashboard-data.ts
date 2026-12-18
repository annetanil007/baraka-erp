import { mockInventory, mockKPIs } from "@/lib/mock-data";

export type DashboardData = {
  source: "demo";
  viewer: {
    name: string;
    role: string;
  };
  todaysRevenue: number;
  revenueChange: number;
  receivablesDue: number;
  inventoryAlerts: number;
  stockWatch: typeof mockInventory;
};

export async function getDashboardData(): Promise<DashboardData> {
  return {
    source: "demo",
    viewer: {
      name: "Sara Al Rashidi",
      role: "Finance Manager",
    },
    todaysRevenue: mockKPIs.todaysRevenue,
    revenueChange: mockKPIs.revenueChange,
    receivablesDue: 682000,
    inventoryAlerts: mockKPIs.inventoryAlerts,
    stockWatch: mockInventory.filter((item) => item.status !== "OK").slice(0, 3),
  };
}

import {
  LayoutDashboard,
  PlusCircle,
  Map,
  ChartNoAxesCombined,
  ShieldCheck,
} from "lucide-react";
export const navigation = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/report", label: "Report Issue", icon: PlusCircle },
  { to: "/map", label: "City Map", icon: Map },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { to: "/admin", label: "Administration", icon: ShieldCheck },
];

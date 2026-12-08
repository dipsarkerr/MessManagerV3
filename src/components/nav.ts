import {
  Armchair,
  BarChart3,
  Bell,
  CalendarDays,
  DoorOpen,
  Home,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShoppingBasket,
  Soup,
  Users,
  Vote,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { TKey } from "@/lib/i18n";
import type { NavPath } from "@/lib/types";

export interface NavItem {
  path: NavPath;
  label: TKey;
  icon: LucideIcon;
}

/** The sidebar, in the order it is shown. A group without a title has no heading. */
export const NAV_GROUPS: { title: TKey | null; items: NavItem[] }[] = [
  { title: null, items: [{ path: "/dashboard", label: "dashboard", icon: LayoutDashboard }] },
  {
    title: "groupDaily",
    items: [
      { path: "/meals", label: "meals", icon: Soup },
      { path: "/expenses", label: "expenses", icon: ShoppingBasket },
      { path: "/deposits", label: "deposits", icon: Wallet },
    ],
  },
  {
    title: "groupPeople",
    items: [
      { path: "/members", label: "members", icon: Users },
      { path: "/rooms", label: "rooms", icon: DoorOpen },
      { path: "/reports", label: "reports", icon: BarChart3 },
      { path: "/schedule", label: "schedule", icon: CalendarDays },
    ],
  },
  {
    title: "groupCommunity",
    items: [
      { path: "/notifications", label: "notifications", icon: Bell },
      { path: "/chat", label: "chat", icon: MessageSquare },
      { path: "/polls", label: "polls", icon: Vote },
      { path: "/maintenance", label: "maintenance", icon: Wrench },
    ],
  },
  {
    title: "groupMarket",
    items: [
      { path: "/to-let", label: "tolet", icon: Home },
      { path: "/marketplace", label: "marketplace", icon: Armchair },
    ],
  },
  { title: null, items: [{ path: "/settings", label: "settings", icon: Settings }] },
];

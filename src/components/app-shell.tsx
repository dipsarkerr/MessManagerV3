// The layout shared by every page: sidebar, top bar and (on phones) bottom navigation.

import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Check,
  ChevronsUpDown,
  Download,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Settings,
  ShoppingBasket,
  Soup,
  Sun,
  Vote,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { NAV_GROUPS } from "@/components/nav";
import { ConfirmDialog, Field, FormDialog, MemberAvatar } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { formatDateTime } from "@/lib/format";
import { useApp } from "@/lib/store";
import type { NavPath } from "@/lib/types";
import { cn } from "@/lib/utils";
import { supabaseConfigured, useAuth } from "@/lib/auth";

function usePathname() {
  return useRouterState({ select: (state) => state.location.pathname });
}

/** Unread notifications of the types the user has not switched off in Settings. */
function useUnread() {
  const { data, settings } = useApp();
  return data.notifications.filter((n) => !n.read && settings.notificationPrefs[n.type]);
}

function Logo() {
  return (
    <Link to="/dashboard" className="flex items-center gap-2.5 px-2 py-1.5">
      <img src="/favicon.svg" alt="" width={28} height={28} className="size-7 shrink-0" />
      <span className="text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
        MessMate
      </span>
    </Link>
  );
}

function AppSidebar() {
  const { t } = useApp();
  const pathname = usePathname();
  const unread = useUnread().length;
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b">
        <Logo />
      </SidebarHeader>
      <SidebarContent>
        {NAV_GROUPS.map((group, index) => (
          <SidebarGroup key={index} className="py-1">
            {group.title ? <SidebarGroupLabel>{t(group.title)}</SidebarGroupLabel> : null}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.path}
                      tooltip={t(item.label)}
                    >
                      <Link to={item.path} onClick={() => setOpenMobile(false)}>
                        <item.icon />
                        <span>{t(item.label)}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.path === "/notifications" && unread > 0 ? (
                      <SidebarMenuBadge>{unread}</SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

function MessSelector() {
  const { settings, mess, switchMess, createMess } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  const handleCreateMess = () => {
    const cleanName = name.trim();
    const cleanAddress = address.trim();
    if (!cleanName || !cleanAddress) {
      toast.error("Enter the mess name and address");
      return;
    }

    createMess(cleanName, cleanAddress);
    setCreateOpen(false);
    setName("");
    setAddress("");
    toast.success(`${cleanName} created`);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="max-w-44 justify-between gap-2 bg-card sm:max-w-64">
            <span className="truncate">{mess.name}</span>
            <ChevronsUpDown className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuLabel>Your messes</DropdownMenuLabel>
          {settings.messes.map((m) => (
            <DropdownMenuItem
              key={m.id}
              onSelect={() => {
                if (m.id === mess.id) return;
                switchMess(m.id);
                toast.success(`Switched to ${m.name}`);
              }}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.name}</p>
                <p className="truncate text-xs text-muted-foreground">{m.address}</p>
              </div>
              {m.id === mess.id ? <Check className="text-primary" /> : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              setName("");
              setAddress("");
              setCreateOpen(true);
            }}
          >
            <Plus /> Create a mess
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <FormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create a mess"
        description="Add the mess name and address. You’ll be its admin, and the new mess will start without sample records."
        submitLabel="Create mess"
        onSubmit={handleCreateMess}
      >
        <Field label="Mess name">
          <Input
            autoFocus
            autoComplete="organization"
            placeholder="e.g. Green View Mess"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </Field>
        <Field label="Address">
          <Input
            autoComplete="street-address"
            placeholder="e.g. House 12, Dhanmondi, Dhaka"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            required
          />
        </Field>
        <p className="text-xs leading-5 text-muted-foreground">
          The mess is saved in this browser. You can switch between messes from this menu.
        </p>
      </FormDialog>
    </>
  );
}

/** Shows an "Install app" button only when the browser offers installation. */
function InstallButton() {
  const { t } = useApp();
  const [prompt, setPrompt] = useState<Event | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!prompt) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      className="hidden bg-card sm:inline-flex"
      onClick={() => {
        // "prompt" is not in the standard Event type yet.
        void (prompt as Event & { prompt: () => Promise<void> }).prompt();
        setPrompt(null);
      }}
    >
      <Download /> {t("installApp")}
    </Button>
  );
}

function NotificationBell() {
  const { update, t } = useApp();
  const navigate = useNavigate();
  const unread = useUnread();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t("notifications")}>
          <Bell />
          {unread.length > 0 ? (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-destructive-foreground">
              {unread.length}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>
          {unread.length > 0 ? `${unread.length} unread` : "You're all caught up"}
        </DropdownMenuLabel>
        {unread.slice(0, 5).map((n) => (
          <DropdownMenuItem
            key={n.id}
            className="items-start"
            onSelect={() => {
              update("notifications", n.id, { read: true });
              void navigate({ to: n.link });
            }}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{n.title}</p>
              <p className="truncate text-xs text-muted-foreground">{n.body}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateTime(n.time)}</p>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/notifications" className="justify-center text-primary">
            {t("viewAll")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProfileMenu() {
  const { data, settings, currentUser, switchUser, updateSettings, resetDemo, t } = useApp();
  const { user, signOut } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);
  const dark = settings.theme === "dark";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Profile menu"
            className="cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          >
            <MemberAvatar name={currentUser.name} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>
            <p className="truncate">{user?.user_metadata.full_name ?? currentUser.name}</p>
            {user?.email ? (
              <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
            ) : null}
            <p className="text-xs font-normal text-muted-foreground">{currentUser.role}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>{t("viewAs")}</DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-56">
              <DropdownMenuRadioGroup
                value={currentUser.id}
                onValueChange={(id) => {
                  switchUser(id);
                  const member = data.members.find((m) => m.id === id);
                  toast.success(`Now viewing as ${member?.name ?? "member"}`);
                }}
              >
                {data.members.map((m) => (
                  <DropdownMenuRadioItem key={m.id} value={m.id}>
                    <span className="truncate">{m.name}</span>
                    <span className="ml-auto pl-2 text-xs text-muted-foreground">{m.role}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => updateSettings({ theme: dark ? "light" : "dark" })}>
            {dark ? <Sun /> : <Moon />} {dark ? t("lightMode") : t("darkMode")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/settings">
              <Settings /> {t("settings")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
            <RotateCcw /> {t("resetDemo")}
          </DropdownMenuItem>
          {supabaseConfigured ? (
            <DropdownMenuItem
              onSelect={() => {
                void signOut()
                  .then(() => toast.success("Signed out"))
                  .catch((error: unknown) =>
                    toast.error(error instanceof Error ? error.message : "Could not sign out"),
                  );
              }}
            >
              <LogOut /> Sign out
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset this mess's demo data?"
        description="Everything you added or changed in this mess will be replaced with fresh sample data."
        confirmLabel="Reset"
        onConfirm={() => {
          resetDemo();
          toast.success("Demo data has been reset");
        }}
      />
    </>
  );
}

function TopBar() {
  return (
    <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-3 sm:px-4">
      <SidebarTrigger className="hidden md:inline-flex" />
      <Link to="/dashboard" className="md:hidden" aria-label="MessMate dashboard">
        <img src="/favicon.svg" alt="" width={28} height={28} className="size-7" />
      </Link>
      <MessSelector />
      <div className="ml-auto flex items-center gap-1.5">
        <InstallButton />
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
  );
}

const BOTTOM_ITEMS: {
  path: NavPath;
  label: "home" | "meals" | "bazar" | "polls";
  icon: typeof Soup;
}[] = [
  { path: "/dashboard", label: "home", icon: LayoutDashboard },
  { path: "/meals", label: "meals", icon: Soup },
  { path: "/expenses", label: "bazar", icon: ShoppingBasket },
  { path: "/polls", label: "polls", icon: Vote },
];

function BottomNav() {
  const { t } = useApp();
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();
  const itemClass = "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium";

  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-20 flex border-t bg-card md:hidden"
    >
      {BOTTOM_ITEMS.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className={cn(
            itemClass,
            pathname === item.path ? "text-primary" : "text-muted-foreground",
          )}
        >
          <item.icon className="size-5" />
          {item.label === "polls" ? "Polls" : t(item.label)}
        </Link>
      ))}
      <button
        type="button"
        onClick={toggleSidebar}
        className={cn(itemClass, "cursor-pointer text-muted-foreground")}
      >
        <Menu className="size-5" />
        {t("more")}
      </button>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-3 pt-5 pb-24 sm:px-6 md:pb-10">
            {children}
          </main>
        </div>
        <BottomNav />
      </div>
    </SidebarProvider>
  );
}

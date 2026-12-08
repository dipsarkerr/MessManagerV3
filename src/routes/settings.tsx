import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { ConfirmDialog, fail, Field, MemberAvatar, MemberSelect, PageHeader, Panel, SimpleSelect } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { NOTIFICATION_TYPES, type CurrencyStyle, type Language, type Theme } from "@/lib/types";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Your profile, mess information, language, theme, currency and notification preferences."),
  component: SettingsPage,
});

/** One settings row: a label and description on the left, a control on the right. */
function Row({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

function SettingsPage() {
  const { settings, mess, currentUser, isManager, update, updateMess, deleteMess, updateSettings, switchUser, resetDemo, t, money } = useApp();
  const [profile, setProfile] = useState({ name: "", phone: "", email: "" });
  const [messForm, setMessForm] = useState({ name: "", address: "" });
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteMess, setConfirmDeleteMess] = useState(false);

  // Refill the forms when the viewed member or the mess changes.
  useEffect(() => {
    setProfile({ name: currentUser.name, phone: currentUser.phone, email: currentUser.email });
  }, [currentUser.id, currentUser.name, currentUser.phone, currentUser.email]);
  useEffect(() => {
    setMessForm({ name: mess.name, address: mess.address });
  }, [mess.id, mess.name, mess.address]);

  const saveProfile = () => {
    if (!profile.name.trim()) return fail("Enter your name");
    if (!/^[0-9+\-\s]{7,}$/.test(profile.phone.trim())) return fail("Enter a valid phone number");
    update("members", currentUser.id, { name: profile.name.trim(), phone: profile.phone.trim(), email: profile.email.trim() });
    toast.success("Profile saved");
  };

  const saveMess = () => {
    if (!messForm.name.trim()) return fail("Enter the mess name");
    updateMess({ name: messForm.name.trim(), address: messForm.address.trim() });
    toast.success("Mess information saved");
  };

  const removeMess = () => {
    const messName = mess.name;
    if (!deleteMess(mess.id)) return fail("At least one mess must remain");
    setConfirmDeleteMess(false);
    toast.success(`${messName} deleted`);
  };

  return (
    <>
      <PageHeader title={t("settings")} description="Changes are saved in this browser and apply immediately." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="User profile">
          <form
            className="grid gap-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile();
            }}
          >
            <div className="flex items-center gap-3">
              <MemberAvatar name={profile.name || currentUser.name} size="lg" />
              <div className="text-sm">
                <p className="font-medium">{currentUser.name}</p>
                <p className="text-muted-foreground">{currentUser.role}</p>
              </div>
            </div>
            <Field label="Full name">
              <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone">
                <Input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </Field>
              <Field label="Email">
                <Input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </Field>
            </div>
            <Button type="submit" className="w-fit">
              Save profile
            </Button>
          </form>
        </Panel>

        <Panel title="Mess information">
          <form
            className="grid gap-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveMess();
            }}
          >
            <Field label="Mess name">
              <Input disabled={!isManager} value={messForm.name} onChange={(e) => setMessForm({ ...messForm, name: e.target.value })} />
            </Field>
            <Field label="Address" {...(isManager ? {} : { hint: "Only admins and managers can change mess information." })}>
              <Input disabled={!isManager} value={messForm.address} onChange={(e) => setMessForm({ ...messForm, address: e.target.value })} />
            </Field>
            {isManager ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" className="w-fit">
                  Save mess information
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="w-fit"
                  disabled={settings.messes.length <= 1}
                  onClick={() => setConfirmDeleteMess(true)}
                >
                  <Trash2 /> Delete mess
                </Button>
                {settings.messes.length <= 1 ? (
                  <span className="text-xs text-muted-foreground">At least one mess must remain.</span>
                ) : null}
              </div>
            ) : null}
          </form>
        </Panel>

        <Panel title="Display">
          <div className="divide-y">
            <Row label="Language" description="Menus and dashboard labels switch between English and Bangla.">
              <SimpleSelect<Language>
                label="Language"
                className="w-36"
                value={settings.language}
                onChange={(language) => updateSettings({ language })}
                options={[
                  { value: "en", label: "English" },
                  { value: "bn", label: "বাংলা" },
                ]}
              />
            </Row>
            <Row label="Theme">
              <SimpleSelect<Theme>
                label="Theme"
                className="w-36"
                value={settings.theme}
                onChange={(theme) => updateSettings({ theme })}
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
              />
            </Row>
            <Row label="Currency display" description={`Example: ${money(12500)}`}>
              <SimpleSelect<CurrencyStyle>
                label="Currency display"
                className="w-36"
                value={settings.currency}
                onChange={(currency) => updateSettings({ currency })}
                options={[
                  { value: "symbol", label: "৳ 1,000" },
                  { value: "tk", label: "Tk 1,000" },
                  { value: "code", label: "BDT 1,000" },
                ]}
              />
            </Row>
            <Row label="Week starts on" description="Used by the meal and bazar calendars.">
              <SimpleSelect
                label="Week starts on"
                className="w-36"
                value={String(settings.weekStartsOn)}
                onChange={(value) => updateSettings({ weekStartsOn: Number(value) as 0 | 1 | 6 })}
                options={[
                  { value: "6", label: "Saturday" },
                  { value: "0", label: "Sunday" },
                  { value: "1", label: "Monday" },
                ]}
              />
            </Row>
          </div>
        </Panel>

        <Panel title="Member preferences">
          <div className="divide-y">
            {(["breakfast", "lunch", "dinner"] as const).map((meal) => (
              <Row key={meal} label={`Default ${meal}`} description="Pre-selected when you add a meal entry.">
                <Switch
                  aria-label={`Default ${meal}`}
                  checked={settings.defaultMeals[meal]}
                  onCheckedChange={(on) => updateSettings({ defaultMeals: { ...settings.defaultMeals, [meal]: on } })}
                />
              </Row>
            ))}
            <Row label="My meals" description="Turn off when you are away from the mess.">
              <Switch
                aria-label="My meals"
                checked={currentUser.mealOn}
                onCheckedChange={(mealOn) => {
                  update("members", currentUser.id, { mealOn });
                  toast.success(`Your meal is now ${mealOn ? "on" : "off"}`);
                }}
              />
            </Row>
          </div>
        </Panel>

        <Panel title="Notification preferences">
          <p className="border-b px-4 py-2.5 text-xs text-muted-foreground">
            Types you switch off no longer count in the bell and sidebar badge.
          </p>
          <div className="divide-y">
            {NOTIFICATION_TYPES.map((type) => (
              <Row key={type} label={type}>
                <Switch
                  aria-label={type}
                  checked={settings.notificationPrefs[type]}
                  onCheckedChange={(on) => updateSettings({ notificationPrefs: { ...settings.notificationPrefs, [type]: on } })}
                />
              </Row>
            ))}
          </div>
        </Panel>

        <Panel title="Account preferences" className="h-fit">
          <div className="divide-y">
            <Row label="Hide my balance on the dashboard" description="Useful when showing your screen to others.">
              <Switch aria-label="Hide my balance" checked={settings.hideBalance} onCheckedChange={(hideBalance) => updateSettings({ hideBalance })} />
            </Row>
            <Row label={t("viewAs")} description="Demo only: try the app as an admin, manager or member.">
              <MemberSelect
                label={t("viewAs")}
                className="w-40"
                value={currentUser.id}
                onChange={(id) => {
                  switchUser(id);
                  toast.success("Switched member");
                }}
              />
            </Row>
            <Row label={t("resetDemo")} description="Replace this mess's data with fresh sample data.">
              <Button variant="outline" size="sm" onClick={() => setConfirmReset(true)}>
                Reset
              </Button>
            </Row>
          </div>
        </Panel>
      </div>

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
      <ConfirmDialog
        open={confirmDeleteMess}
        onOpenChange={setConfirmDeleteMess}
        title={`Delete ${mess.name}?`}
        description="This removes the mess and its saved demo data from this browser. This action cannot be undone."
        confirmLabel="Delete mess"
        onConfirm={removeMess}
      />
    </>
  );
}

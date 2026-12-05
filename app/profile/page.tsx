'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Check,
  LandPlot,
  Languages,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  RotateCcw,
  User,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { LanguageSwitcher } from '@/components/language-switcher';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useKrishi } from '@/context/krishi-context';
import { BIHAR_DISTRICTS, formatLandSize, LAND_UNITS } from '@/data/bihar-locations';
import { cn } from '@/lib/utils';
import type { LandUnit, Language } from '@/types/krishi';

export default function ProfilePage() {
  const router = useRouter();
  const {
    hydrated,
    uid,
    dbStatus,
    copy,
    profile,
    activeCrops,
    updateProfile,
    resetDemoData,
    logout,
    showToast,
  } = useKrishi();

  const [editOpen, setEditOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [draftName, setDraftName] = useState(profile.name);
  const [draftMobile, setDraftMobile] = useState(profile.mobile);
  const [draftVillage, setDraftVillage] = useState(profile.village);
  const [draftDistrict, setDraftDistrict] = useState(profile.district);
  const [draftLand, setDraftLand] = useState(String(profile.totalLand));
  const [draftLanguage, setDraftLanguage] = useState<Language>(profile.preferredLanguage);
  const [savingProfile, setSavingProfile] = useState(false);

  if (!hydrated) {
    return (
      <AppShell title={copy.profile.heading} backHref="/my-crops">
        <PageLoadingSkeleton />
      </AppShell>
    );
  }

  const openEditModal = () => {
    setDraftName(profile.name);
    setDraftMobile(profile.mobile);
    setDraftVillage(profile.village);
    setDraftDistrict(profile.district);
    setDraftLand(String(profile.totalLand));
    setDraftLanguage(profile.preferredLanguage);
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const parsedLand = Number.parseFloat(draftLand);
    const ok = await updateProfile({
      name: draftName.trim() || profile.name,
      mobile: draftMobile.trim() || profile.mobile,
      village: draftVillage.trim() || profile.village,
      block: draftVillage.trim() || profile.block,
      district: draftDistrict || profile.district,
      preferredLanguage: draftLanguage,
      totalLand:
        Number.isFinite(parsedLand) && parsedLand > 0 ? parsedLand : profile.totalLand,
    });
    setSavingProfile(false);
    setEditOpen(false);
    showToast(
      ok ? 'Profile saved to DB' : 'Profile saved locally',
      ok
        ? 'Your profile & language preference are stored in MongoDB.'
        : 'Database unreachable right now; saved in local cache.',
      ok ? 'success' : 'warning'
    );
  };

  const handleSignOut = () => {
    logout();
    showToast('Signed out', 'Redirecting to login screen.', 'info');
    router.push('/login');
  };

  return (
    <AppShell
      title={copy.profile.heading}
      subtitle="Manage your personal farm details, land units & notification preferences"
      backHref="/dashboard"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Profile Header Card */}
        <Card className="overflow-hidden border-[#DCE9D8]">
          <div className="bg-gradient-to-r from-[#14532D] to-[#15803D] p-6 text-white">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/15 text-xl font-extrabold text-white ring-2 ring-white/30 backdrop-blur-xs">
                  {profile.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.photoUrl}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    profile.avatarInitials
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold">{profile.name}</h2>
                    <Badge variant={uid && dbStatus === 'synced' ? 'default' : 'amber'}>
                      {uid && dbStatus === 'synced' ? 'MongoDB Synced' : 'Local Cache'}
                    </Badge>
                  </div>
                  {profile.email ? (
                    <p className="mt-0.5 text-xs text-emerald-100/85">{profile.email}</p>
                  ) : null}
                  <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm text-emerald-100">
                    <MapPin className="h-3.5 w-3.5 text-amber-300" />
                    <span>
                      {profile.village}, {profile.district}, {profile.state}
                    </span>
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={openEditModal}
                className="bg-white text-[#14532D] hover:bg-emerald-50 font-bold"
              >
                <Pencil className="h-4 w-4" />
                <span>{copy.profile.editProfile}</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl bg-[#F6FAF4] p-3.5">
              <Phone className="h-4.5 w-4.5 text-[#15803D]" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#5E7467]">Mobile Number</p>
                <p className="truncate text-sm font-bold text-[#14281D]">
                  {profile.mobile || 'Not added yet'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#F6FAF4] p-3.5">
              <LandPlot className="h-4.5 w-4.5 text-amber-600" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#5E7467]">Total Farm Land</p>
                <p className="truncate text-sm font-bold text-[#14281D]">
                  {formatLandSize(profile.totalLand, profile.preferredUnit)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#F6FAF4] p-3.5">
              <User className="h-4.5 w-4.5 text-[#15803D]" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#5E7467]">Active Crops</p>
                <p className="truncate text-sm font-bold text-[#14281D]">
                  {activeCrops.length} Registered
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Language & Land Unit Preferences */}
        <Card id="preferences" className="space-y-5 p-5 sm:p-6">
          <h3 className="text-lg font-extrabold text-[#14281D]">
            Language & Measurement Preferences
          </h3>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6EFE4] bg-[#FAFDF9] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                <Languages className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#14281D]">Preferred Language</p>
                <p className="text-xs text-[#52665A]">
                  Switch between English and Hindi interface labels.
                </p>
              </div>
            </div>
            <LanguageSwitcher />
          </div>

          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-[#14281D]">
              Preferred Land Measurement Unit (Bihar Units Supported)
            </label>
            <p className="text-xs text-[#52665A]">
              Farm totals on your dashboard automatically adapt to your selected unit.
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {LAND_UNITS.map((unit: LandUnit) => {
                const active = profile.preferredUnit === unit;
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => {
                      updateProfile({ preferredUnit: unit });
                      showToast('Preferred unit updated', `Now showing farm totals in ${unit}.`);
                    }}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-all cursor-pointer',
                      active
                        ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D] ring-1 ring-[#15803D]'
                        : 'border-[#DCE6DA] bg-white text-[#42594B] hover:border-[#15803D]'
                    )}
                  >
                    {active ? <Check className="h-3.5 w-3.5" /> : null}
                    <span>{unit}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Notification Preferences */}
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#15803D]" />
            <h3 className="text-lg font-extrabold text-[#14281D]">
              Notification Preferences
            </h3>
          </div>

          <div className="space-y-3">
            {(
              [
                {
                  key: 'weatherAlerts',
                  title: 'Weather & Rain Warnings',
                  desc: 'Get notified ahead of rainfall, wind, fog, or temperature drops in your district.',
                },
                {
                  key: 'irrigationReminders',
                  title: 'Irrigation & Soil Alerts',
                  desc: 'Alerts when topsoil moisture approaches crop stage thresholds.',
                },
                {
                  key: 'fertilizerSchedule',
                  title: 'Fertilizer & Stage Alerts',
                  desc: 'Timely alerts for split Urea, DAP, Potash & crop stage transitions.',
                },
                {
                  key: 'diseaseAlerts',
                  title: 'Pest & Disease Watch',
                  desc: 'Local warnings for Rust, Late Blight, and Mustard Aphids.',
                },
                {
                  key: 'dailySummary',
                  title: 'Hourly Crop Alert Summary',
                  desc: 'Prioritized summary of weather & lifecycle advisories.',
                },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6EFE4] bg-[#FAFDF9] p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-[#14281D]">{item.title}</p>
                  <p className="text-xs text-[#52665A]">{item.desc}</p>
                </div>
                <Switch
                  checked={profile.notifications[item.key]}
                  onCheckedChange={(checked) => {
                    updateProfile({
                      notifications: {
                        ...profile.notifications,
                        [item.key]: checked,
                      },
                    });
                    showToast('Preference saved', `${item.title} ${checked ? 'enabled' : 'paused'}.`, 'info');
                  }}
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Prototype Utilities & Sign Out */}
        <Card className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-extrabold text-[#14281D]">
              Prototype Controls & Account
            </h3>
            <p className="text-xs text-[#52665A]">
              {uid
                ? 'Synced with Firebase MongoDB under your Google account (including language preference).'
                : 'Stored locally in your browser via localStorage.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetConfirmOpen(true)}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Farm Data</span>
            </Button>
            <Button type="button" variant="destructive" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span>{copy.profile.signOut}</span>
            </Button>
          </div>
        </Card>
      </div>

      {/* Edit Profile Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Farmer Profile</DialogTitle>
            <DialogDescription>
              Update your profile information saved locally on this device.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355241]">
                Farmer Name
              </label>
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355241]">
                  Mobile Number
                </label>
                <Input
                  value={draftMobile}
                  onChange={(e) => setDraftMobile(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355241]">
                  Total Land ({profile.preferredUnit})
                </label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  value={draftLand}
                  onChange={(e) => setDraftLand(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355241]">
                  Village
                </label>
                <Input
                  value={draftVillage}
                  onChange={(e) => setDraftVillage(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355241]">
                  District (Bihar)
                </label>
                <select
                  value={draftDistrict}
                  onChange={(e) => setDraftDistrict(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  {BIHAR_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355241]">
                Preferred Language
              </label>
              <select
                value={draftLanguage}
                onChange={(e) => setDraftLanguage(e.target.value as Language)}
                className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
              >
                <option value="en">English (EN)</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : copy.profile.saveChanges}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset Farm Data?"
        description="This will clear your registered crops, diagnoses, and assistant chats while keeping your Google account profile and live Open-Meteo weather."
        confirmLabel="Reset Farm Data"
        onConfirm={() => {
          resetDemoData();
          showToast('Farm data cleared', 'Your crops, diagnoses, and chats were reset.');
        }}
      />
    </AppShell>
  );
}

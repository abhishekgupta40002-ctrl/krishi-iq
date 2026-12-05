'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Archive,
  Calendar,
  Droplets,
  MapPin,
  MoreVertical,
  Pencil,
  Sparkles,
  Sprout,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { CropHealthBadge } from '@/components/crop-health-badge';
import { SafeImage } from '@/components/safe-image';
import { WeatherGlyph } from '@/components/weather-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useKrishi } from '@/context/krishi-context';
import { formatLandSize } from '@/data/bihar-locations';
import { deriveCropWeatherInsights } from '@/lib/open-meteo';
import { daysBetween, formatReadableDate } from '@/lib/utils';
import type { Crop, CropHealthStatus } from '@/types/krishi';

export function CropCard({ crop }: { crop: Crop }) {
  const {
    language,
    copy,
    todayIso,
    getWeatherForCrop,
    updateCrop,
    archiveCrop,
    deleteCrop,
    showToast,
  } = useKrishi();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [draftVariety, setDraftVariety] = useState(crop.variety);
  const [draftField, setDraftField] = useState(crop.fieldName);
  const [draftSize, setDraftSize] = useState(String(crop.landSize));
  const [draftHealth, setDraftHealth] = useState<CropHealthStatus>(crop.healthStatus);
  const [draftNextActivity, setDraftNextActivity] = useState(crop.nextActivity);

  const daysSinceSowing = daysBetween(crop.sowingDate, todayIso);
  const cropWeather = getWeatherForCrop(crop);
  const weatherInsights = cropWeather ? deriveCropWeatherInsights(crop, cropWeather) : null;

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSize = Number.parseFloat(draftSize);
    updateCrop(crop.id, {
      variety: draftVariety.trim() || crop.variety,
      fieldName: draftField.trim() || crop.fieldName,
      landSize: Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : crop.landSize,
      healthStatus: draftHealth,
      nextActivity: draftNextActivity.trim() || crop.nextActivity,
    });
    setEditOpen(false);
    showToast('Crop updated', `${crop.name} details saved locally.`);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="krishi-card-hover flex h-full flex-col overflow-hidden">
          <div className="relative h-44 w-full overflow-hidden bg-[#E5EFE3]">
            <SafeImage
              src={crop.image}
              alt={`${crop.name} (${crop.variety})`}
              fill
              className="object-cover transition-transform duration-500 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

            <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
              <CropHealthBadge status={crop.healthStatus} language={language} />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Manage ${crop.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#14281D] shadow-sm backdrop-blur-xs transition-colors hover:bg-white cursor-pointer"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => {
                      setDraftVariety(crop.variety);
                      setDraftField(crop.fieldName);
                      setDraftSize(String(crop.landSize));
                      setDraftHealth(crop.healthStatus);
                      setDraftNextActivity(crop.nextActivity);
                      setEditOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4 text-[#15803D]" />
                    <span>Edit Crop</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      archiveCrop(crop.id, !crop.archived);
                      showToast(
                        crop.archived ? 'Crop restored' : 'Crop archived',
                        `${crop.name} moved ${crop.archived ? 'back to active crops' : 'to archive'}.`,
                        'info'
                      );
                    }}
                  >
                    <Archive className="h-4 w-4 text-amber-600" />
                    <span>{crop.archived ? 'Restore Crop' : 'Archive Crop'}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setDeleteOpen(true)}
                    className="text-red-700 focus:bg-red-50 focus:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Crop</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="truncate text-lg font-extrabold tracking-tight">
                  {language === 'hi' ? crop.nameHi : crop.name}
                </h3>
                <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                  {crop.season}
                </span>
              </div>
              <p className="truncate text-xs text-white/90">
                {crop.variety} · {crop.fieldName}
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
            <div className="space-y-3.5">
              {/* Field meta pills */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 rounded-xl bg-[#F5F9F3] px-2.5 py-2 text-[#3B5244]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span className="truncate font-semibold">
                    {formatLandSize(crop.landSize, crop.landUnit)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-xl bg-[#F5F9F3] px-2.5 py-2 text-[#3B5244]">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span className="truncate font-semibold">Day {daysSinceSowing}</span>
                </div>
              </div>

              {/* Dates & Stage */}
              <div className="space-y-1.5 text-xs text-[#52665A]">
                <div className="flex items-center justify-between gap-2">
                  <span>Sowing Date:</span>
                  <span className="font-semibold text-[#14281D]">
                    {formatReadableDate(crop.sowingDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Est. Harvest:</span>
                  <span className="font-semibold text-[#14281D]">
                    {formatReadableDate(crop.estimatedHarvestDate)}
                  </span>
                </div>
              </div>

              {/* Lifecycle progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#14532D]">
                    <Sprout className="h-3.5 w-3.5 text-[#15803D]" />
                    <span className="truncate">{crop.currentStageName}</span>
                  </span>
                  <span className="shrink-0 font-bold text-[#15803D]">
                    {crop.lifecycleProgress}%
                  </span>
                </div>
                <Progress value={crop.lifecycleProgress} />
              </div>

              {/* Live Open-Meteo Field Weather & Soil Strip */}
              {cropWeather && weatherInsights ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCEAD8] bg-[#F4FAF2] px-3 py-2 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold text-[#14532D]">
                    <WeatherGlyph code={cropWeather.conditionCode} className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {cropWeather.currentTemp}°C · {cropWeather.condition}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-bold text-sky-700">
                    <Droplets className="h-3 w-3" />
                    {weatherInsights.soilMoisturePercent}%
                  </span>
                </div>
              ) : null}

              {/* Next recommended activity */}
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Next Recommended Activity
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-[#14281D]">
                  {crop.nextActivity}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Button asChild variant="outline" size="sm" className="h-10 rounded-xl font-bold">
                <Link href={`/my-crops/${crop.id}`}>{copy.home.viewDetails}</Link>
              </Button>
              <Button asChild size="sm" className="h-10 rounded-xl font-bold">
                <Link href={`/my-crops/${crop.id}/assistant`}>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Ask AI</span>
                </Link>
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Edit Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {crop.name}</DialogTitle>
            <DialogDescription>
              Update your field details or current crop status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3B5244]">
                  Variety
                </label>
                <Input
                  value={draftVariety}
                  onChange={(e) => setDraftVariety(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3B5244]">
                  Field Name
                </label>
                <Input
                  value={draftField}
                  onChange={(e) => setDraftField(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3B5244]">
                  Land Size ({crop.landUnit})
                </label>
                <Input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={draftSize}
                  onChange={(e) => setDraftSize(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3B5244]">
                  Crop Health Status
                </label>
                <select
                  value={draftHealth}
                  onChange={(e) => setDraftHealth(e.target.value as CropHealthStatus)}
                  className="flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3 text-sm text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  <option value="healthy">Healthy</option>
                  <option value="attention">Needs Attention</option>
                  <option value="risk">High Watch</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#3B5244]">
                Next Activity
              </label>
              <Input
                value={draftNextActivity}
                onChange={(e) => setDraftNextActivity(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${crop.name}?`}
        description={`This will permanently remove ${crop.name} (${crop.fieldName}) and its local schedule from your dashboard.`}
        confirmLabel="Delete Crop"
        destructive
        onConfirm={() => {
          deleteCrop(crop.id);
          showToast('Crop deleted', `${crop.name} was removed.`, 'warning');
        }}
      />
    </>
  );
}

'use client';

import { useState } from 'react';
import {
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface FieldPinCoordinates {
  latitude: number;
  longitude: number;
  pinnedLabel?: string;
}

interface PlaceSearchResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  label: string;
}

export function FieldLocationPinPicker({
  latitude,
  longitude,
  pinnedLabel,
  fallbackLocationText,
  compact = false,
  onPinChange,
}: {
  latitude?: number;
  longitude?: number;
  pinnedLabel?: string;
  fallbackLocationText: string;
  compact?: boolean;
  onPinChange: (pin: FieldPinCoordinates | null) => void;
}) {
  const isPinned =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [manualOpen, setManualOpen] = useState(false);
  const [latInput, setLatInput] = useState(() => (isPinned ? String(latitude) : '25.5941'));
  const [lonInput, setLonInput] = useState(() => (isPinned ? String(longitude) : '85.1376'));
  const [labelInput, setLabelInput] = useState(() => pinnedLabel || '');

  const handleUseGps = () => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is not supported in this browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const label = pinnedLabel?.trim() || `GPS Pin (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`;
        setLatInput(String(lat));
        setLonInput(String(lon));
        setLabelInput(label);
        onPinChange({ latitude: lat, longitude: lon, pinnedLabel: label });
      },
      () => {
        setGpsLoading(false);
        setGpsError('Location permission denied. Search a nearby town or enter coordinates below.');
      },
      { timeout: 8000 }
    );
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    setGpsError(null);
    try {
      const res = await fetch(`/api/weather?action=geocode&q=${encodeURIComponent(q)}&count=5`);
      const data = (await res.json()) as { results?: PlaceSearchResult[] };
      const list = Array.isArray(data.results) ? data.results : [];
      setSearchResults(list);
      if (list.length === 0) {
        setGpsError(`No places found matching "${q}". Try district or town name.`);
      }
    } catch {
      setGpsError('Could not search places right now. Check connection or enter coordinates.');
    } finally {
      setSearching(false);
    }
  };

  const handleApplyManual = () => {
    setGpsError(null);
    const lat = Number.parseFloat(latInput);
    const lon = Number.parseFloat(lonInput);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      setGpsError('Enter valid coordinates (Latitude -90 to 90, Longitude -180 to 180).');
      return;
    }
    onPinChange({
      latitude: Number(lat.toFixed(4)),
      longitude: Number(lon.toFixed(4)),
      pinnedLabel: labelInput.trim() || `${fallbackLocationText} Pin`,
    });
    setManualOpen(false);
  };

  return (
    <div
      className={cn(
        'rounded-2xl border border-[#CBE2C8] bg-[#F6FAF4] space-y-2.5',
        compact ? 'p-3' : 'p-4'
      )}
    >
      {/* Pin Status Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={cn(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
              isPinned ? 'bg-[#15803D] text-white shadow-xs' : 'bg-white text-[#15803D] border border-[#DCE6DA]'
            )}
          >
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#14281D]">
              {isPinned ? 'Pinned Plot Coordinates' : 'Pin Exact Field Location'}
            </p>
            {isPinned ? (
              <p className="truncate text-[11px] font-semibold text-[#15803D]">
                {pinnedLabel ? `${pinnedLabel} · ` : ''}
                {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
              </p>
            ) : (
              <p className="text-[11px] text-[#52665A]">
                Currently using {fallbackLocationText}. Pin exact coordinates for plot-level Open-Meteo weather & AI advice.
              </p>
            )}
          </div>
        </div>

        {isPinned ? (
          <button
            type="button"
            onClick={() => {
              onPinChange(null);
              setSearchResults([]);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DCE6DA] bg-white px-2 py-1 text-[10px] font-bold text-[#52665A] hover:text-red-700 cursor-pointer"
            title="Clear pinned coordinates"
          >
            <X className="h-3 w-3" />
            <span>Clear</span>
          </button>
        ) : null}
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={isPinned ? 'outline' : 'default'}
          disabled={gpsLoading}
          onClick={handleUseGps}
          className="h-8 rounded-xl text-[11px] font-bold"
        >
          {gpsLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Crosshair className="h-3.5 w-3.5" />
          )}
          <span>{gpsLoading ? 'Locating...' : 'Pin Current GPS'}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant={manualOpen ? 'secondary' : 'outline'}
          onClick={() => setManualOpen((v) => !v)}
          className="h-8 rounded-xl text-[11px] font-bold"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#15803D]" />
          <span>{manualOpen ? 'Hide Coords' : 'Enter Lat/Lon'}</span>
        </Button>
      </div>

      {/* Search & Pin Place via Open-Meteo Geocoding */}
      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6C8275]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSearch();
              }
            }}
            placeholder="Search village, block or landmark..."
            className="h-8 bg-white pl-8 text-xs"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={searching || searchQuery.trim().length < 2}
          onClick={() => void handleSearch()}
          className="h-8 rounded-xl px-3 text-xs font-bold"
        >
          {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Pin Place'}
        </Button>
      </div>

      {searchResults.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {searchResults.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                const lat = Number(p.latitude.toFixed(4));
                const lon = Number(p.longitude.toFixed(4));
                setLatInput(String(lat));
                setLonInput(String(lon));
                setLabelInput(p.label);
                onPinChange({ latitude: lat, longitude: lon, pinnedLabel: p.label });
                setSearchResults([]);
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer"
            >
              <Compass className="h-3 w-3 text-[#15803D]" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      {/* Manual Coordinate Inputs */}
      {manualOpen ? (
        <div className="space-y-2 rounded-xl border border-[#DCE6DA] bg-white p-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-0.5 block text-[10px] font-bold text-[#52665A]">Latitude</label>
              <Input
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                placeholder="25.5941"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-bold text-[#52665A]">Longitude</label>
              <Input
                value={lonInput}
                onChange={(e) => setLonInput(e.target.value)}
                placeholder="85.1376"
                className="h-8 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-bold text-[#52665A]">
              Pin Label (optional)
            </label>
            <Input
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="e.g., Near East Canal Plot"
              className="h-8 text-xs"
            />
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleApplyManual}
            className="h-8 w-full rounded-xl text-xs font-bold"
          >
            Save Coordinates Pin
          </Button>
        </div>
      ) : null}

      {gpsError ? <p className="text-[11px] font-medium text-amber-800">{gpsError}</p> : null}
    </div>
  );
}

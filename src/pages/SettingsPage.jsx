import React from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import {
  CANVAS_PRESETS,
  FONT_OPTIONS,
  PRIMARY_PRESETS,
  RADIUS_OPTIONS,
  useThemeStore,
} from '../store/useThemeStore.js';
import { cn } from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input, Label } from '../components/ui/input.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

export default function SettingsPage() {
  const {
    primaryColor,
    accentColor,
    canvasBg,
    borderColor,
    fontId,
    radiusId,
    defaultView,
    defaultPageSize,
    density,
    updateTheme,
    applyPrimaryPreset,
    applyCanvasPreset,
    resetTheme,
  } = useThemeStore();

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="Settings"
        subtitle="Configure application-wide theme colors, typography, corner radius, and default collection preferences."
        actions={
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={resetTheme}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Theme Defaults</span>
          </Button>
        }
      />

      {/* Primary Brand & Sidebar Color */}
      <section className="theme-card p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--theme-border-soft)] pb-4">
          <div>
            <h3 className="text-base font-bold text-[var(--theme-text)] flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--theme-primary)]" />
              Primary Theme &amp; Dark Sidebar Color
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[var(--theme-text-muted)]">
              The navigation sidebar always uses your primary color as its dark
              background with white text, along with buttons, focus rings, and active
              highlights.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PRIMARY_PRESETS.map((preset) => {
            const active =
              primaryColor.toLowerCase() === preset.primary.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPrimaryPreset(preset.id)}
                className={cn(
                  'flex flex-col gap-2.5 rounded-[var(--theme-radius)] border p-3 text-left transition-all cursor-pointer',
                  active
                    ? 'border-[var(--theme-primary)] bg-[var(--theme-tint)] ring-2 ring-[var(--theme-primary)]/20'
                    : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:bg-[var(--theme-tint)]/60'
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: preset.primary }}
                  >
                    {active && <Check className="h-4 w-4 stroke-[2.5]" />}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--theme-text-muted)]">
                    {preset.primary}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[var(--theme-text)]">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--theme-border-soft)]">
          <div className="space-y-1.5">
            <Label htmlFor="custom-primary-color">Custom Primary Hex Color</Label>
            <div className="flex items-center gap-2.5">
              <input
                id="custom-primary-color"
                type="color"
                value={primaryColor}
                onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                aria-label="Pick primary color"
                className="h-10 w-12 shrink-0 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-1 cursor-pointer"
              />
              <Input
                value={primaryColor}
                onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                aria-label="Primary color hex code"
                className="font-mono uppercase"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-accent-color">Secondary Accent Color</Label>
            <div className="flex items-center gap-2.5">
              <input
                id="custom-accent-color"
                type="color"
                value={accentColor}
                onChange={(e) => updateTheme({ accentColor: e.target.value })}
                aria-label="Pick accent color"
                className="h-10 w-12 shrink-0 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-1 cursor-pointer"
              />
              <Input
                value={accentColor}
                onChange={(e) => updateTheme({ accentColor: e.target.value })}
                aria-label="Accent color hex code"
                className="font-mono uppercase"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Canvas Palette */}
      <section className="theme-card p-5 sm:p-6 space-y-4">
        <div className="border-b border-[var(--theme-border-soft)] pb-3">
          <h3 className="text-base font-bold text-[var(--theme-text)]">
            Workspace Surface &amp; Canvas Tint
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[var(--theme-text-muted)]">
            Clean, calm clinical tints without dull gray backgrounds.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {CANVAS_PRESETS.map((preset) => {
            const active = canvasBg.toLowerCase() === preset.bg.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyCanvasPreset(preset.id)}
                className={cn(
                  'rounded-[var(--theme-radius)] border p-3 text-left transition-all cursor-pointer space-y-2',
                  active
                    ? 'border-[var(--theme-primary)] ring-2 ring-[var(--theme-primary)]/20'
                    : 'border-[var(--theme-border)] hover:border-[var(--theme-primary)]/60'
                )}
                style={{ backgroundColor: preset.bg }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="h-6 w-12 rounded border bg-white"
                    style={{ borderColor: preset.border }}
                  />
                  {active && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--theme-primary)] text-white">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[var(--theme-text)]">
                  {preset.name}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography, Corner Radius, & Data Defaults */}
      <section className="theme-card p-5 sm:p-6 space-y-5">
        <div className="border-b border-[var(--theme-border-soft)] pb-3">
          <h3 className="text-base font-bold text-[var(--theme-text)]">
            Typography, Shape &amp; Collection Defaults
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[var(--theme-text-muted)]">
            All styling preferences are managed in Zustand and persisted across
            sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Application Font Family</Label>
            <ThemedSelect
              value={fontId}
              onValueChange={(val) => updateTheme({ fontId: val })}
              ariaLabel="Application font family"
              options={FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Component Corner Radius</Label>
            <ThemedSelect
              value={radiusId}
              onValueChange={(val) => updateTheme({ radiusId: val })}
              ariaLabel="Component corner radius"
              options={RADIUS_OPTIONS.map((r) => ({ value: r.id, label: r.label }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Interface Density</Label>
            <ThemedSelect
              value={density}
              onValueChange={(val) => updateTheme({ density: val })}
              ariaLabel="Interface density"
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Default List Layout</Label>
            <ThemedSelect
              value={defaultView}
              onValueChange={(val) => updateTheme({ defaultView: val })}
              ariaLabel="Default list layout"
              options={[
                { value: 'card', label: 'Card View (Default)' },
                { value: 'table', label: 'Table View' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Default Items Per Page</Label>
            <ThemedSelect
              value={String(defaultPageSize)}
              onValueChange={(val) => updateTheme({ defaultPageSize: Number(val) })}
              ariaLabel="Default items per page"
              options={[
                { value: '6', label: '6 items per page' },
                { value: '9', label: '9 items per page' },
                { value: '12', label: '12 items per page' },
                { value: '20', label: '20 items per page' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-border-color">Card Border Color</Label>
            <div className="flex items-center gap-2">
              <input
                id="custom-border-color"
                type="color"
                value={borderColor}
                onChange={(e) => updateTheme({ borderColor: e.target.value })}
                aria-label="Pick border color"
                className="h-10 w-12 shrink-0 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-1 cursor-pointer"
              />
              <Input
                value={borderColor}
                onChange={(e) => updateTheme({ borderColor: e.target.value })}
                aria-label="Border color hex code"
                className="font-mono uppercase"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

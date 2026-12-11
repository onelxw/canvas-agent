import { type ReactNode, useState } from "react";
import { ConfigProvider, Select, Switch } from "antd";
import { useTranslation } from "react-i18next";

import i18n from "@/i18n";
import { type CanvasTheme } from "@/lib/canvas-theme";
import { findImageSizePreset, imageAspectRatios, imageSizePresets } from "@/lib/image-size";
import { parsePixelSize } from "@/lib/media-size";
import type { AiConfig } from "@/stores/use-config-store";

const qualityOptions = [
    { value: "auto", labelKey: "auto" },
    { value: "high", labelKey: "high" },
    { value: "medium", labelKey: "medium" },
    { value: "low", labelKey: "low" },
];
const DIMENSION_STEP = 16;
const canvasDropdownProps = {
    classNames: { popup: { root: "canvas-image-size-dropdown" } },
    styles: { popup: { root: { zIndex: 1301 } } },
} as const;

export const imageQualityOptions = qualityOptions.map((item) => ({ value: item.value, get label() { return i18n.t(`settingsPanels.common.${item.labelKey}`); } }));
export const imageAspectOptions = [
    ...imageSizePresets.map(({ ratio, resolution, size }) => ({ value: size, label: `${ratio} (${resolution})` })),
    { value: "auto", get label() { return i18n.t("settingsPanels.common.auto"); } },
];

type ImageSettingsPanelProps = {
    config: AiConfig;
    onConfigChange: (key: "quality" | "size" | "count" | "background", value: string) => void;
    theme: CanvasTheme;
    showTitle?: boolean;
    className?: string;
    maxCount?: number;
    quickCount?: number;
    variant?: "detailed" | "workbench";
};

export function ImageSettingsPanel({ config, onConfigChange, theme, showTitle = true, className = "w-[320px] space-y-4 rounded-2xl px-1 py-0.5", maxCount = 15, quickCount = 10, variant = "detailed" }: ImageSettingsPanelProps) {
    const { t } = useTranslation();
    const [snapDimensionToStep, setSnapDimensionToStep] = useState(true);
    const quality = config.quality || "auto";
    const count = Math.max(1, Math.min(maxCount, Math.floor(Math.abs(Number(config.count)) || 1)));
    const activeSize = config.size.trim().toLowerCase() || "auto";
    const transparentBackground = config.background === "transparent";
    const preset = findImageSizePreset(activeSize);
    const selectedSize = preset?.size ?? activeSize;
    const pixels = parsePixelSize(selectedSize);
    const selectedRatio = preset?.ratio ?? (pixels ? formatAspectRatio(pixels.width, pixels.height) : activeSize);
    const hasPresetRatio = imageAspectRatios.includes(selectedRatio);
    const ratioOptions = imageAspectRatios.map((value) => ({ value, label: value }));
    if (!hasPresetRatio && selectedRatio !== "auto") ratioOptions.push({ value: selectedRatio, label: selectedRatio });
    ratioOptions.push({ value: "auto", label: t("settingsPanels.common.auto") });

    const resolutionOptions: Array<{ value: string; label: string; dimensions: string }> = imageSizePresets
        .filter(({ ratio }) => ratio === selectedRatio)
        .map(({ size, resolution }) => ({ value: size, label: resolution, dimensions: size.replace("x", " × ") }));
    if (!preset) resolutionOptions.unshift({ value: activeSize, label: t(activeSize === "auto" ? "settingsPanels.common.auto" : "settingsPanels.image.custom"), dimensions: pixels ? `${pixels.width} × ${pixels.height}` : "" });

    const selectRatio = (ratio: string) => {
        const nextPreset = imageSizePresets.find((item) => item.ratio === ratio && item.resolution === (preset?.resolution ?? "1K"));
        if (nextPreset || ratio === "auto") onConfigChange("size", nextPreset?.size ?? "auto");
    };
    const fallbackDimension = activeSize === "auto" ? 0 : 1024;
    const dimensions = pixels ?? { width: fallbackDimension, height: fallbackDimension };
    const updateDimension = (key: "width" | "height", value: number | null) => {
        const next = Math.max(1, Math.floor(value || dimensions[key] || 1024));
        const width = key === "width" ? next : dimensions.width;
        const height = key === "height" ? next : dimensions.height;
        onConfigChange("size", `${alignDimension(width, snapDimensionToStep)}x${alignDimension(height, snapDimensionToStep)}`);
    };
    const workbench = variant === "workbench";
    const selectSize = workbench ? "large" : "middle";
    const dropdownProps = workbench ? undefined : canvasDropdownProps;
    const sizeSettings = (
        <>
            <SelectSetting title={t("settingsPanels.image.aspectRatio")} color={theme.node.muted}>
                <Select {...dropdownProps} className="w-full" size={selectSize} aria-label={t("settingsPanels.image.aspectRatio")} value={selectedRatio} options={ratioOptions} onChange={selectRatio} />
            </SelectSetting>
            <SelectSetting title={t("settingsPanels.image.resolution")} color={theme.node.muted}>
                <Select
                    {...dropdownProps}
                    className="w-full"
                    size={selectSize}
                    aria-label={t("settingsPanels.image.resolution")}
                    value={selectedSize}
                    options={resolutionOptions}
                    disabled={!hasPresetRatio}
                    popupMatchSelectWidth={190}
                    optionRender={({ data }) => <SelectOptionLabel primary={data.label} secondary={data.dimensions} />}
                    onChange={(value) => onConfigChange("size", value)}
                />
            </SelectSetting>
        </>
    );

    if (workbench) {
        return (
            <ImageSettingsTheme theme={theme}>
                <div className={className} style={{ color: theme.node.text }} onMouseDown={(event) => event.stopPropagation()}>
                    {showTitle ? <div className="text-lg font-semibold">{t("settingsPanels.image.title")}</div> : null}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {sizeSettings}
                        <SelectSetting title={t("settingsPanels.image.quality")} color={theme.node.muted}>
                            <Select className="w-full" size="large" value={quality} options={qualityOptions.map((item) => ({ value: item.value, label: t(`settingsPanels.common.${item.labelKey}`) }))} onChange={(value) => onConfigChange("quality", value)} />
                        </SelectSetting>
                        <SelectSetting title={t("settingsPanels.image.count")} color={theme.node.muted}>
                            <Select className="w-full" size="large" value={String(count)} options={Array.from({ length: maxCount }, (_, index) => ({ value: String(index + 1), label: t("settingsPanels.image.images", { count: index + 1 }) }))} onChange={(value) => onConfigChange("count", value)} />
                        </SelectSetting>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <div className="space-y-0.5">
                            <SettingTitle color={theme.node.muted}>{t("settingsPanels.image.transparent")}</SettingTitle>
                            <div className="text-xs" style={{ color: theme.node.muted, opacity: 0.75 }}>
                                {t("settingsPanels.image.transparentHint")}
                            </div>
                        </div>
                        <span onMouseDown={(event) => event.stopPropagation()}>
                            <Switch size="small" checked={transparentBackground} onChange={(checked) => onConfigChange("background", checked ? "transparent" : "")} />
                        </span>
                    </div>
                </div>
            </ImageSettingsTheme>
        );
    }

    return (
        <ImageSettingsTheme theme={theme}>
            <div
                className={className}
                style={{ color: theme.node.text }}
                onMouseDown={(event) => {
                    event.stopPropagation();
                    if (event.target instanceof HTMLInputElement) return;
                    const activeInput = document.activeElement;
                    if (activeInput instanceof HTMLInputElement && activeInput.type === "number" && event.currentTarget.contains(activeInput)) activeInput.blur();
                }}
            >
                {showTitle ? <div className="text-lg font-semibold">{t("settingsPanels.image.title")}</div> : null}
                <div className="grid grid-cols-2 gap-3">{sizeSettings}</div>
                <div className="space-y-2.5">
                    <SettingTitle color={theme.node.muted}>{t("settingsPanels.image.quality")}</SettingTitle>
                    <div className="grid grid-cols-4 gap-2.5">
                        {qualityOptions.map((item) => (
                            <OptionPill key={item.value} selected={quality === item.value} theme={theme} onClick={() => onConfigChange("quality", item.value)}>
                                {t(`settingsPanels.common.${item.labelKey}`)}
                            </OptionPill>
                        ))}
                    </div>
                </div>
                <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                        <SettingTitle color={theme.node.muted}>{t("settingsPanels.image.size")}</SettingTitle>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium" style={{ color: theme.node.muted }}>
                                {t("settingsPanels.image.align16")}
                            </span>
                            <span title={t("settingsPanels.image.align16Hint")} onMouseDown={(event) => event.stopPropagation()}>
                                <Switch size="small" checked={snapDimensionToStep} onChange={setSnapDimensionToStep} />
                            </span>
                        </div>
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                        <DimensionInput prefix="W" value={dimensions.width} disabled={activeSize === "auto"} theme={theme} alignToStep={snapDimensionToStep} onChange={(value) => updateDimension("width", value)} />
                        <span className="text-lg opacity-45">↔</span>
                        <DimensionInput prefix="H" value={dimensions.height} disabled={activeSize === "auto"} theme={theme} alignToStep={snapDimensionToStep} onChange={(value) => updateDimension("height", value)} />
                    </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                        <SettingTitle color={theme.node.muted}>{t("settingsPanels.image.transparent")}</SettingTitle>
                        <div className="text-xs" style={{ color: theme.node.muted, opacity: 0.75 }}>
                            {t("settingsPanels.image.transparentHint")}
                        </div>
                    </div>
                    <span onMouseDown={(event) => event.stopPropagation()}>
                        <Switch size="small" checked={transparentBackground} onChange={(checked) => onConfigChange("background", checked ? "transparent" : "")} />
                    </span>
                </div>
                <div className="space-y-2.5">
                    <SettingTitle color={theme.node.muted}>{t("settingsPanels.image.count")}</SettingTitle>
                    <div className="grid grid-cols-4 gap-2.5">
                        {Array.from({ length: quickCount }, (_, index) => index + 1).map((value) => (
                            <OptionPill key={value} selected={count === value} theme={theme} onClick={() => onConfigChange("count", String(value))}>
                                {t("settingsPanels.image.images", { count: value })}
                            </OptionPill>
                        ))}
                        <CountInput value={count} max={maxCount} theme={theme} onChange={(value) => onConfigChange("count", String(value || 1))} />
                    </div>
                </div>
            </div>
        </ImageSettingsTheme>
    );
}

export function ImageSettingsTheme({ theme, children }: { theme: CanvasTheme; children: ReactNode }) {
    return (
        <ConfigProvider
            theme={{
                token: { colorBgContainer: theme.toolbar.panel, colorBgElevated: theme.toolbar.panel, colorBorder: theme.node.stroke, colorPrimary: theme.node.activeStroke, colorText: theme.node.text, colorTextLightSolid: theme.node.panel },
                components: { Button: { defaultBg: theme.toolbar.panel, defaultBorderColor: theme.node.stroke, defaultColor: theme.node.text } },
            }}
        >
            {children}
        </ConfigProvider>
    );
}

export function imageQualityLabel(value: string) {
    return (["auto", "high", "medium", "low"].includes(value) ? i18n.t(`settingsPanels.common.${value}`) : value);
}

export function imageSizeLabel(size: string) {
    const preset = findImageSizePreset(size);
    return preset ? `${preset.ratio} (${preset.resolution})` : size === "auto" ? i18n.t("settingsPanels.common.auto") : size;
}

function OptionPill({ selected, theme, onClick, children }: { selected: boolean; theme: CanvasTheme; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            className="h-9 cursor-pointer rounded-full border px-2 text-sm transition hover:opacity-80"
            style={{ background: "transparent", borderColor: selected ? theme.node.text : theme.node.stroke, color: theme.node.text }}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={onClick}
        >
            {children}
        </button>
    );
}

function DimensionInput({ prefix, value, disabled, theme, alignToStep, onChange }: { prefix: string; value: number; disabled: boolean; theme: CanvasTheme; alignToStep: boolean; onChange: (value: number | null) => void }) {
    const commit = (input: HTMLInputElement) => {
        const next = alignDimension(Math.max(1, Math.floor(Number(input.value) || value || 1024)), alignToStep);
        input.value = String(next);
        onChange(next);
    };

    return (
        <label className="flex h-9 overflow-hidden rounded-xl text-sm" style={{ background: theme.node.fill, color: theme.node.text, opacity: disabled ? 0.55 : 1 }}>
            <span className="grid w-9 place-items-center" style={{ color: theme.node.muted }}>
                {prefix}
            </span>
            <input
                type="number"
                min={1}
                disabled={disabled}
                className="min-w-0 flex-1 bg-transparent px-2 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                defaultValue={value || ""}
                key={`${prefix}-${value}`}
                onBlur={(event) => commit(event.currentTarget)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                }}
                onMouseDown={(event) => event.stopPropagation()}
            />
        </label>
    );
}

function CountInput({ value, max, theme, onChange }: { value: number; max: number; theme: CanvasTheme; onChange: (value: number | null) => void }) {
    return (
        <label className="col-span-2 flex h-9 overflow-hidden rounded-full border text-sm" style={{ borderColor: theme.node.stroke, color: theme.node.text }}>
            <input
                type="number"
                min={1}
                max={max}
                className="min-w-0 flex-1 bg-transparent px-3 text-center outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                style={{ color: theme.node.text, WebkitTextFillColor: theme.node.text }}
                value={value || ""}
                onChange={(event) => onChange(Number(event.target.value) || null)}
                onMouseDown={(event) => event.stopPropagation()}
            />
        </label>
    );
}

function SettingTitle({ children, color }: { children: string; color: string }) {
    return (
        <div className="text-xs font-medium" style={{ color }}>
            {children}
        </div>
    );
}

function SelectSetting({ title, color, children }: { title: string; color: string; children: ReactNode }) {
    return (
        <label className="block min-w-0 space-y-1.5">
            <SettingTitle color={color}>{title}</SettingTitle>
            {children}
        </label>
    );
}

function SelectOptionLabel({ primary, secondary }: { primary: string; secondary: string }) {
    return (
        <span className="flex min-w-0 items-center justify-between gap-2">
            <span className="shrink-0">{primary}</span>
            <span className="shrink-0 text-[11px] opacity-55">{secondary}</span>
        </span>
    );
}

function alignDimension(value: number, enabled: boolean) {
    return enabled ? Math.ceil(value / DIMENSION_STEP) * DIMENSION_STEP : value;
}

function formatAspectRatio(width: number, height: number) {
    const divisor = greatestCommonDivisor(width, height);
    return `${Math.max(1, Math.round(width / divisor))}:${Math.max(1, Math.round(height / divisor))}`;
}

function greatestCommonDivisor(left: number, right: number): number {
    let a = Math.max(1, Math.round(left));
    let b = Math.max(1, Math.round(right));
    while (b) [a, b] = [b, a % b];
    return a;
}

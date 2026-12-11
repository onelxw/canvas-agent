const imageResolutions = ["1K", "2K", "4K"] as const;
const sizesByRatio = {
    "1:1": ["1024x1024", "2048x2048", "2880x2880"],
    "16:9": ["1536x864", "2048x1152", "3840x2160"],
    "4:3": ["1152x864", "2048x1536", "3264x2448"],
    "3:2": ["1152x768", "2112x1408", "3504x2336"],
};

export const imageSizePresets = Object.entries(sizesByRatio).flatMap(([ratio, sizes]) => {
    const reversedRatio = ratio.split(":").reverse().join(":");
    const presets = imageResolutions.map((resolution, index) => ({ ratio, resolution, size: sizes[index] }));
    if (reversedRatio === ratio) return presets;
    return [...presets, ...presets.map(({ resolution, size }) => ({ ratio: reversedRatio, resolution, size: size.split("x").reverse().join("x") }))];
});

export const imageAspectRatios = [...new Set(imageSizePresets.map(({ ratio }) => ratio))];

export function findImageSizePreset(value: string) {
    const size = value.trim().toLowerCase();
    return imageSizePresets.find((preset) => preset.size === size || (preset.ratio === size && preset.resolution === "1K"));
}

import { EditorTip } from "./ui/editor-tip";
import { Button } from "@featul/ui/components/button";
import { Input } from "@featul/ui/components/input";
import { cn } from "@featul/ui/lib/utils";
import { Undo2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { HexColorPicker } from "react-colorful";
import "../styles/color-picker.css";

const PRESET_COLORS = [
  "#fb7185", // Rose
  "#fdba74", // Orange
  "#d9f99d", // Lime
  "#a7f3d0", // Emerald
  "#a5f3fc", // Cyan
  "#a5b4fc", // Indigo
  "#fbbf24", // Amber
  "#f472b6", // Pink
];

export const ColorPicker = ({
  color,
  onChange,
  onClear,
}: {
  color?: string;
  onChange: (color: string) => void;
  onClear: () => void;
}) => {
  const [hexInput, setHexInput] = useState(color || "");

  useEffect(() => {
    setHexInput(color || "");
  }, [color]);

  const handleHexInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setHexInput(value);

      // Validate hex color format
      if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
        onChange(value);
      }
    },
    [onChange]
  );

  const handleColorChange = useCallback(
    (newColor: string) => {
      setHexInput(newColor);
      onChange(newColor);
    },
    [onChange]
  );

  return (
    <div className="color-picker flex flex-col gap-3">
      <div className="w-full overflow-hidden rounded-md">
        <HexColorPicker
          color={color || "#000000"}
          onChange={handleColorChange}
        />
      </div>

      {/* Hex Input */}
      <div className="flex items-center gap-3">
        <Input
          className="h-9 font-mono text-xs flex-1"
          onChange={handleHexInputChange}
          placeholder="#000000"
          value={hexInput}
        />
        <EditorTip label="Reset color">
          <Button
            className="h-9 shrink-0"
            onClick={onClear}
            size="icon"
            aria-label="Reset color"
            type="button"
            variant="plain"
          >
            <Undo2 className="size-4" />
          </Button>
        </EditorTip>
      </div>

      {/* Preset Colors */}
      <div className="grid grid-cols-8 gap-1.5">
        {PRESET_COLORS.map((presetColor) => (
          <EditorTip key={presetColor} label={presetColor}>
            <button
              className={cn(
                "aspect-square w-full cursor-pointer rounded-[0.5rem] border transition-colors",
                color === presetColor
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              )}
              onClick={() => handleColorChange(presetColor)}
              style={{ backgroundColor: presetColor }}
              aria-label={presetColor}
              type="button"
            />
          </EditorTip>
        ))}
      </div>
    </div>
  );
};

import {
  HardHat, Hammer, Paintbrush, Grid3x3, Wrench, Zap, Palette, Anchor, User,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface TradePreset {
  key: string;
  icon: LucideIcon;
  defaultDailyRate: number; // MAD
}

// Moroccan trade presets with duotone icons
export const TRADE_PRESETS: TradePreset[] = [
  { key: "maalem", icon: HardHat, defaultDailyRate: 450 },
  { key: "benai", icon: Hammer, defaultDailyRate: 280 },
  { key: "gebbas", icon: Paintbrush, defaultDailyRate: 300 },
  { key: "zellayji", icon: Grid3x3, defaultDailyRate: 320 },
  { key: "plombier", icon: Wrench, defaultDailyRate: 350 },
  { key: "electricien", icon: Zap, defaultDailyRate: 380 },
  { key: "peintre", icon: Palette, defaultDailyRate: 300 },
  { key: "ferrailleur", icon: Anchor, defaultDailyRate: 330 },
  { key: "khaddam", icon: User, defaultDailyRate: 180 },
];

export function getTradeIcon(trade: string | null | undefined): LucideIcon {
  const preset = TRADE_PRESETS.find((t) => t.key === trade);
  return preset?.icon ?? User;
}

import { BookOpen, Box, Coffee, Droplets, Dumbbell, Moon, Pencil, Smartphone } from "lucide-react";
import type { HabitIcon } from "@/lib/types";

const MAP = {
  droplets: Droplets,
  box: Box,
  pencil: Pencil,
  book: BookOpen,
  moon: Moon,
  phone: Smartphone,
  dumbbell: Dumbbell,
  coffee: Coffee,
} as const;

export const HABIT_ICONS = Object.keys(MAP) as HabitIcon[];

export function HabitGlyph({ icon, className }: { icon: HabitIcon; className?: string }) {
  const Icon = MAP[icon];
  return <Icon className={className ?? "size-4"} />;
}

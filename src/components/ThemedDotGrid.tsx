"use client";

import { useTheme } from "next-themes";
import DotGrid from "./DotGrid";

type DotGridProps = Omit<React.ComponentProps<typeof DotGrid>, "baseColor" | "activeColor">;

/** DotGrid with dot colors that follow the active theme (canvas can't read CSS variables). */
export default function ThemedDotGrid(props: DotGridProps) {
  const { resolvedTheme } = useTheme();
  const light = resolvedTheme === "light";
  return (
    <DotGrid
      {...props}
      baseColor={light ? "#e4e4e7" : "#1a1a1a"}   // subtle dots on #fafafa / #0a0a0a
      activeColor={light ? "#d8b407" : "#f0c808"} // brand yellow (slightly deeper on light)
    />
  );
}

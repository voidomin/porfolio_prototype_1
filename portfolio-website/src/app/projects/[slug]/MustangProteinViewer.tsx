"use client";

import dynamic from "next/dynamic";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";

const ProteinRibbonPreview = dynamic(() => import("@/components/projects/ProteinRibbonPreview"), {
  ssr: false,
});

export function MustangProteinViewer() {
  return (
    <SectionErrorBoundary name="mustang-protein-3d">
      <ProteinRibbonPreview />
    </SectionErrorBoundary>
  );
}

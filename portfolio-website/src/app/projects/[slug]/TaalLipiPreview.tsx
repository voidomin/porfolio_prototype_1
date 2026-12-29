"use client";

import dynamic from "next/dynamic";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";

const TaalChakraPreview = dynamic(() => import("@/components/projects/TaalChakraPreview"), {
  ssr: false,
});

export function TaalLipiPreview() {
  return (
    <SectionErrorBoundary name="taal-lipi-chakra">
      <TaalChakraPreview />
    </SectionErrorBoundary>
  );
}

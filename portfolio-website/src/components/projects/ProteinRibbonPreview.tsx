"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Dna, RotateCcw } from "lucide-react";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { cn } from "@/lib/utils";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

type RenderStyle = "superposed" | "cartoon" | "backbone";

function buildProteinChainCurve(offsetPhase: number, rmsdJitter: number): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  const totalPoints = 44;

  for (let i = 0; i < totalPoints; i++) {
    const t = i / (totalPoints - 1);
    const angle = t * Math.PI * 5.2 + offsetPhase;
    // Alpha-helix + beta-loop fold silhouette
    const radius = 0.72 + Math.sin(t * Math.PI * 2.1) * 0.28;
    const x = (t - 0.5) * 4.4 + Math.sin(angle * 0.6) * rmsdJitter;
    const y = Math.sin(angle) * radius + Math.cos(t * Math.PI * 3) * rmsdJitter;
    const z = Math.cos(angle) * radius + Math.sin(t * Math.PI * 2.5) * rmsdJitter;
    points.push(new THREE.Vector3(x, y, z));
  }

  return new THREE.CatmullRomCurve3(points);
}

interface ProteinMeshProps {
  styleMode: RenderStyle;
  dragRotationRef: React.MutableRefObject<{ x: number; y: number }>;
  isDraggingRef: React.MutableRefObject<boolean>;
  prefersReducedMotion: boolean;
}

const ProteinModel = ({
  styleMode,
  dragRotationRef,
  isDraggingRef,
  prefersReducedMotion,
}: ProteinMeshProps) => {
  const groupRef = useRef<THREE.Group>(null);

  const { chainAGeo, chainBGeo, residuesA, residuesB } = useMemo(() => {
    const curveA = buildProteinChainCurve(0, 0);
    const curveB = buildProteinChainCurve(0.28, 0.14);

    const radius = styleMode === "backbone" ? 0.045 : 0.11;
    const geoA = new THREE.TubeGeometry(curveA, 96, radius, 12, false);
    const geoB = new THREE.TubeGeometry(curveB, 96, radius * 0.92, 12, false);

    const resA = curveA.getSpacedPoints(18);
    const resB = curveB.getSpacedPoints(18);

    return { chainAGeo: geoA, chainBGeo: geoB, residuesA: resA, residuesB: resB };
  }, [styleMode]);

  useEffect(() => {
    return () => {
      chainAGeo.dispose();
      chainBGeo.dispose();
    };
  }, [chainAGeo, chainBGeo]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (!isDraggingRef.current && !prefersReducedMotion) {
      dragRotationRef.current.y += Math.min(delta, 0.05) * 0.35;
    }
    groupRef.current.rotation.y += (dragRotationRef.current.y - groupRef.current.rotation.y) * 0.12;
    groupRef.current.rotation.x += (dragRotationRef.current.x - groupRef.current.rotation.x) * 0.12;
  });

  const showChainB = styleMode !== "cartoon";
  const showResidues = styleMode !== "backbone";

  return (
    <group ref={groupRef}>
      {/* Reference Chain A (Wild-Type CcdB) */}
      <mesh geometry={chainAGeo}>
        <meshStandardMaterial
          color="#10b981"
          roughness={0.32}
          metalness={0.18}
          wireframe={styleMode === "backbone"}
        />
      </mesh>

      {/* Aligned Target Chain B (Stabilized Mutant) */}
      {showChainB && (
        <mesh geometry={chainBGeo}>
          <meshStandardMaterial
            color="#f59e0b"
            roughness={0.35}
            metalness={0.16}
            transparent
            opacity={0.9}
            wireframe={styleMode === "backbone"}
          />
        </mesh>
      )}

      {/* Alpha-carbon / key stabilizing mutation residue markers */}
      {showResidues &&
        residuesA.map((pt, i) => (
          <mesh key={`a-${i}`} position={pt}>
            <sphereGeometry args={[i % 4 === 0 ? 0.145 : 0.085, 14, 14]} />
            <meshStandardMaterial
              color={i % 4 === 0 ? "#6ee7b7" : "#047857"}
              roughness={0.25}
              metalness={0.2}
            />
          </mesh>
        ))}

      {showResidues &&
        showChainB &&
        residuesB.map((pt, i) =>
          i % 3 === 0 ? (
            <mesh key={`b-${i}`} position={pt}>
              <sphereGeometry args={[0.12, 12, 12]} />
              <meshStandardMaterial color="#fcd34d" roughness={0.3} metalness={0.15} />
            </mesh>
          ) : null
        )}
    </group>
  );
};

export default function ProteinRibbonPreview() {
  const prefersReducedMotion = useSafeReducedMotion();
  const [styleMode, setStyleMode] = useState<RenderStyle>("superposed");
  const dragRotationRef = useRef({ x: 0.2, y: 0.4 });
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    dragRotationRef.current.y += dx * 0.01;
    dragRotationRef.current.x = THREE.MathUtils.clamp(
      dragRotationRef.current.x + dy * 0.008,
      -1.1,
      1.1
    );
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleReset = () => {
    dragRotationRef.current = { x: 0.2, y: 0.4 };
  };

  return (
    <GlassPanel padding="lg" className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Dna className="w-4 h-4 text-forest-700" />
          <h2 className="text-xs font-bold uppercase tracking-widest text-forest-700">
            Interactive 3D Superposition Preview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "superposed", label: "Superposed Chains" },
              { id: "cartoon", label: "Cartoon Ribbon" },
              { id: "backbone", label: "Backbone Trace" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setStyleMode(mode.id)}
              className={cn(
                "px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer",
                styleMode === mode.id
                  ? "bg-forest-800 text-white shadow-sm"
                  : "bg-white/75 text-stone-700 border border-stone-200 hover:bg-white"
              )}
            >
              {mode.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset 3D protein view"
            title="Reset rotation"
            className="p-1.5 rounded-full bg-white/75 text-stone-600 border border-stone-200 hover:bg-white hover:text-stone-900 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full h-[300px] sm:h-[340px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0c1d18] via-[#0e2621] to-[#12192e] border border-forest-800/30 cursor-grab active:cursor-grabbing select-none touch-pan-y"
      >
        <Canvas camera={{ position: [0, 0, 5.2], fov: 42 }} dpr={[1, 1.5]} gl={{ antialias: true }}>
          <ambientLight intensity={0.65} />
          <directionalLight position={[5, 6, 5]} intensity={1.6} color="#fff7ed" />
          <directionalLight position={[-5, -3, -4]} intensity={0.7} color="#60a5fa" />
          <ProteinModel
            styleMode={styleMode}
            dragRotationRef={dragRotationRef}
            isDraggingRef={isDraggingRef}
            prefersReducedMotion={prefersReducedMotion}
          />
        </Canvas>

        {/* Legend & quantitative alignment badge */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[11px] text-white/85">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Chain A (Ref)
            </span>
            {styleMode !== "cartoon" && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Chain B (Aligned)
              </span>
            )}
          </div>
          <span className="px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[10px] font-mono text-emerald-200">
            Drag to rotate · Pairwise RMSD 0.84 Å
          </span>
        </div>
      </div>
    </GlassPanel>
  );
}

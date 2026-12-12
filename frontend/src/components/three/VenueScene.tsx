import { AdaptiveDpr, PerspectiveCamera, Preload, Text } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { CameraPreset } from '../../store/useSeatStore';
import type { Event, Seat, VenueLayoutConfig } from '../../types';
import { CameraRig } from './CameraRig';
import { InstancedSeats } from './InstancedSeats';

interface VenueSceneProps {
  event: Event;
  layout: VenueLayoutConfig;
  seats: Seat[];
  inspectedSeat: Seat | null;
  selectedSeatIds: string[];
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  viewFromSeatMode: boolean;
  highlightFrontRowUntil: number;
  nearbyHighlightIds: string[];
  pulsingSeatUntil: Record<string, number>;
  reduceMotion: boolean;
  onSelectSeat: (seat: Seat) => void;
}

function StageAndArchitecture({
  event,
  layout,
  reduceMotion,
}: {
  event: Event;
  layout: VenueLayoutConfig;
  reduceMotion: boolean;
}) {
  const beamLeftRef = useRef<THREE.Mesh>(null);
  const beamRightRef = useRef<THREE.Mesh>(null);
  const { stage, sections } = layout;

  const screenTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, '#0B0A1A');
    grad.addColorStop(0.5, '#6C4DFF');
    grad.addColorStop(1, '#FFB020');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.fillStyle = 'rgba(11, 10, 26, 0.55)';
    ctx.fillRect(42, 42, 940, 428);

    ctx.fillStyle = '#FFB020';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(event.eventCode, 512, 148);

    ctx.fillStyle = '#F4F3FF';
    ctx.font = '800 54px "Anybody", system-ui, sans-serif';
    ctx.fillText(event.name.slice(0, 28), 512, 250);

    ctx.fillStyle = '#9A97B8';
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(event.venue.slice(0, 44), 512, 320);

    // Subtle LED light bars
    for (let i = 0; i < 28; i++) {
      const h = 18 + ((i * 19) % 52);
      ctx.fillStyle = i % 3 === 0 ? '#FFB020' : '#8F7BFF';
      ctx.fillRect(180 + i * 24, 420 - h, 10, h);
    }

    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [event.eventCode, event.name, event.venue]);

  useEffect(() => {
    return () => screenTex.dispose();
  }, [screenTex]);

  useFrame((state) => {
    if (reduceMotion) return;
    const t = state.clock.elapsedTime;
    if (beamLeftRef.current) {
      beamLeftRef.current.rotation.z = -0.32 + Math.sin(t * 0.45) * 0.08;
    }
    if (beamRightRef.current) {
      beamRightRef.current.rotation.z = 0.32 - Math.sin(t * 0.45) * 0.08;
    }
  });

  const lastSec = sections[sections.length - 1];
  const venueOuterRadius = lastSec
    ? lastSec.baseRadius + lastSec.rows * lastSec.rowSpacing + 8
    : 52;

  return (
    <group>
      {/* Ink venue floor */}
      <mesh position={[0, -0.1, stage.z + venueOuterRadius * 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[venueOuterRadius + 16, 64]} />
        <meshStandardMaterial color="#0B0A1A" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Curved tiered risers per section */}
      {sections.map((sec) => {
        const innerR = sec.baseRadius - 0.9;
        const outerR = sec.baseRadius + (sec.rows - 1) * sec.rowSpacing + 1.0;
        const tierHeight = Math.max(0.4, sec.baseElevation + 0.3);
        const startTheta = Math.PI / 2 - sec.arcAngle / 2 - 0.06;
        return (
          <group key={sec.name} position={[0, 0, stage.z]}>
            <mesh
              position={[0, tierHeight / 2 - 0.1, 0]}
              rotation={[-Math.PI / 2, 0, -Math.PI / 2 + startTheta]}
            >
              <ringGeometry args={[innerR, outerR, 48, 1, 0, sec.arcAngle + 0.12]} />
              <meshStandardMaterial
                color={sec.name === 'Balcony' ? '#1D1A3D' : '#14122B'}
                roughness={0.7}
                metalness={0.2}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Floating section label */}
            <Text
              position={[
                0,
                sec.baseElevation + sec.rows * sec.elevationStep + 1.15,
                outerR + 0.5,
              ]}
              fontSize={0.95}
              color="#9A97B8"
              anchorX="center"
              anchorY="middle"
            >
              {sec.name.toUpperCase()}
            </Text>
          </group>
        );
      })}

      {/* Main stage platform */}
      <group position={[0, 0, stage.z]}>
        <mesh position={[0, stage.elevation / 2, 0]}>
          <boxGeometry args={[stage.width, stage.elevation, stage.depth]} />
          <meshStandardMaterial
            color="#14122B"
            roughness={0.4}
            metalness={0.5}
          />
        </mesh>

        {/* Stage front amber/violet edge trim */}
        <mesh position={[0, stage.elevation + 0.03, stage.depth / 2]}>
          <boxGeometry args={[stage.width + 0.1, 0.09, 0.14]} />
          <meshStandardMaterial
            color="#FFB020"
            emissive="#FFB020"
            emissiveIntensity={1.2}
          />
        </mesh>

        {/* Glowing LED Screen */}
        <mesh position={[0, stage.elevation + 3.2, -stage.depth / 2 + 0.4]}>
          <boxGeometry args={[stage.width * 0.88, 5.4, 0.35]} />
          <meshStandardMaterial
            map={screenTex}
            emissive="#6C4DFF"
            emissiveMap={screenTex}
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Volumetric stage light cones */}
        <mesh ref={beamLeftRef} position={[-4.5, stage.elevation + 6.5, 2.2]} rotation={[0.38, 0, -0.32]}>
          <coneGeometry args={[3.4, 15, 24, 1, true]} />
          <meshBasicMaterial
            color="#6C4DFF"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh ref={beamRightRef} position={[4.5, stage.elevation + 6.5, 2.2]} rotation={[0.38, 0, 0.32]}>
          <coneGeometry args={[3.2, 15, 24, 1, true]} />
          <meshBasicMaterial
            color="#FFB020"
            transparent
            opacity={0.055}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function VenueScene(props: VenueSceneProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="size-full touch-none"
    >
      <color attach="background" args={['#0B0A1A']} />
      <fog attach="fog" args={['#0B0A1A', 45, 130]} />

      <PerspectiveCamera makeDefault position={[18, 22, 34]} fov={46} near={0.2} far={220} />
      <AdaptiveDpr pixelated />

      <ambientLight intensity={0.62} color="#9A97B8" />
      <directionalLight position={[12, 26, 18]} intensity={1.1} color="#F4F3FF" />
      <pointLight
        position={[0, props.layout.stage.elevation + 5, props.layout.stage.z + 3]}
        color="#8F7BFF"
        intensity={18}
        distance={60}
      />
      <pointLight
        position={[0, props.layout.stage.elevation + 2, props.layout.stage.z + 6]}
        color="#FFB020"
        intensity={10}
        distance={36}
      />

      <StageAndArchitecture
        event={props.event}
        layout={props.layout}
        reduceMotion={props.reduceMotion}
      />

      <InstancedSeats
        seats={props.seats}
        inspectedSeatId={props.inspectedSeat?._id ?? null}
        selectedSeatIds={props.selectedSeatIds}
        highlightFrontRowUntil={props.highlightFrontRowUntil}
        nearbyHighlightIds={props.nearbyHighlightIds}
        pulsingSeatUntil={props.pulsingSeatUntil}
        reduceMotion={props.reduceMotion}
        onSelectSeat={props.onSelectSeat}
      />

      <CameraRig
        layout={props.layout}
        preset={props.cameraPreset}
        trigger={props.cameraTrigger}
        inspectedSeat={props.inspectedSeat}
        viewFromSeatMode={props.viewFromSeatMode}
        reduceMotion={props.reduceMotion}
      />

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.45}
          luminanceThreshold={0.7}
          luminanceSmoothing={0.22}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.2} darkness={0.55} />
      </EffectComposer>

      <Preload all />
    </Canvas>
  );
}

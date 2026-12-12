import {
  AdaptiveDpr,
  Environment,
  Float,
  PerspectiveCamera,
  Preload,
  Sparkles,
} from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { Event } from '../../types';
import { formatDate, formatPrice, formatTime } from '../../utils/format';

interface HeroTicketSceneProps {
  event?: Event;
  scrollProgressRef: MutableRefObject<number>;
  reduceMotion: boolean;
  onTicketClick?: () => void;
}

/** Builds a rounded-rectangle ticket outline with semi-circular side notches. */
function createTicketShape(width: number, height: number, radius: number, notchRadius: number) {
  const hw = width / 2;
  const hh = height / 2;
  const notchY = -hh * 0.25;
  const shape = new THREE.Shape();

  shape.moveTo(-hw + radius, hh);
  shape.lineTo(hw - radius, hh);
  shape.quadraticCurveTo(hw, hh, hw, hh - radius);
  shape.lineTo(hw, notchY + notchRadius);
  shape.absarc(hw, notchY, notchRadius, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(hw, -hh + radius);
  shape.quadraticCurveTo(hw, -hh, hw - radius, -hh);
  shape.lineTo(-hw + radius, -hh);
  shape.quadraticCurveTo(-hw, -hh, -hw, -hh + radius);
  shape.lineTo(-hw, notchY - notchRadius);
  shape.absarc(-hw, notchY, notchRadius, -Math.PI / 2, Math.PI / 2, true);
  shape.lineTo(-hw, hh - radius);
  shape.quadraticCurveTo(-hw, hh, -hw + radius, hh);

  return shape;
}

/** Generates a crisp procedural ticket artwork CanvasTexture for the front face. */
function createTicketTexture(event?: Event): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Background gradient (Ink -> Electric Violet -> Ink)
  const bg = ctx.createLinearGradient(0, 0, 768, 1024);
  bg.addColorStop(0, '#0B0A1A');
  bg.addColorStop(0.45, '#1D1A3D');
  bg.addColorStop(1, '#14122B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 1024);

  // Top artwork zone with violet-to-amber volumetric glow
  const artGrad = ctx.createLinearGradient(40, 40, 728, 560);
  artGrad.addColorStop(0, '#14122B');
  artGrad.addColorStop(0.55, '#6C4DFF');
  artGrad.addColorStop(1, '#FFB020');
  ctx.fillStyle = artGrad;
  ctx.beginPath();
  ctx.roundRect(38, 38, 692, 520, 32);
  ctx.fill();

  // Stage light beams on ticket art
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#F4F3FF';
  ctx.beginPath();
  ctx.moveTo(180, 38);
  ctx.lineTo(360, 38);
  ctx.lineTo(540, 558);
  ctx.lineTo(120, 558);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Category pill
  ctx.fillStyle = 'rgba(11, 10, 26, 0.72)';
  ctx.beginPath();
  ctx.roundRect(72, 74, 190, 46, 23);
  ctx.fill();
  ctx.fillStyle = '#FFB020';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText((event?.category ?? 'FEATURED').toUpperCase(), 98, 104);

  // Brand mark
  ctx.fillStyle = '#F4F3FF';
  ctx.font = '800 32px "Anybody", system-ui, sans-serif';
  ctx.fillText('FRONTROW', 72, 480);
  ctx.fillStyle = 'rgba(244, 243, 255, 0.78)';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(event?.eventCode ?? 'VIP-01', 72, 518);

  // Dashed tear line aligned with notches (around 62.5% down)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(54, 640);
  ctx.lineTo(714, 640);
  ctx.stroke();
  ctx.setLineDash([]);

  // Event details
  const title = event?.name ?? 'Monsoon Sessions Live';
  ctx.fillStyle = '#F4F3FF';
  ctx.font = '800 40px "Anybody", system-ui, sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 710;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 640 && line) {
      ctx.fillText(line, 56, y);
      line = w;
      y += 46;
      if (y > 760) break;
    } else {
      line = test;
    }
  }
  if (line && y <= 770) ctx.fillText(line, 56, y);

  ctx.fillStyle = '#9A97B8';
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(event?.venue ?? 'Riverside Amphitheatre, Pune', 56, 825);

  // Date & price row
  ctx.fillStyle = '#F4F3FF';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const dateText = event ? `${formatDate(event.startsAt)} • ${formatTime(event.startsAt)}` : 'Upcoming Live Show';
  ctx.fillText(dateText, 56, 900);

  ctx.fillStyle = '#FFB020';
  ctx.font = '800 44px "Anybody", system-ui, sans-serif';
  const priceText = event ? formatPrice(event.ticketPrice) : '₹1,499';
  ctx.fillText(priceText, 56, 962);

  // Minimalist barcode on bottom right
  ctx.fillStyle = 'rgba(244, 243, 255, 0.85)';
  for (let i = 0; i < 24; i++) {
    const bw = i % 3 === 0 ? 6 : 3;
    ctx.fillRect(540 + i * 7, 892, bw, 68);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function TicketMesh({
  event,
  scrollProgressRef,
  reduceMotion,
  onTicketClick,
}: HeroTicketSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  const { extrudeGeo, frontGeo } = useMemo(() => {
    const width = 2.6;
    const height = 3.55;
    const shape = createTicketShape(width, height, 0.22, 0.17);
    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });
    extrude.center();

    // Front artwork plane matching ticket UVs cleanly
    const front = new THREE.ShapeGeometry(shape);
    front.center();
    const pos = front.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      uvs[i * 2] = (px + width / 2) / width;
      uvs[i * 2 + 1] = (py + height / 2) / height;
    }
    front.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    return { extrudeGeo: extrude, frontGeo: front };
  }, []);

  const texture = useMemo(() => createTicketTexture(event), [event]);

  useEffect(() => {
    return () => {
      extrudeGeo.dispose();
      frontGeo.dispose();
      texture.dispose();
    };
  }, [extrudeGeo, frontGeo, texture]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;

    if (reduceMotion) {
      g.rotation.set(0.05, -0.2, 0);
      g.position.set(0, 0, 0);
      return;
    }

    // Smooth mouse parallax + gentle continuous rotation + scroll reaction
    pointerRef.current.x = THREE.MathUtils.lerp(pointerRef.current.x, state.pointer.x, 0.08);
    pointerRef.current.y = THREE.MathUtils.lerp(pointerRef.current.y, state.pointer.y, 0.08);
    const scroll = scrollProgressRef.current;

    const idleYaw = Math.sin(state.clock.elapsedTime * 0.45) * 0.26;
    const targetRotY = idleYaw + pointerRef.current.x * 0.42 + scroll * 1.4;
    const targetRotX = -pointerRef.current.y * 0.25 + scroll * 0.35;

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, Math.min(1, delta * 5));
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, Math.min(1, delta * 5));
    g.position.y = THREE.MathUtils.lerp(g.position.y, -scroll * 0.7, Math.min(1, delta * 5));
  });

  return (
    <Float
      speed={reduceMotion ? 0 : 1.8}
      rotationIntensity={reduceMotion ? 0 : 0.18}
      floatIntensity={reduceMotion ? 0 : 0.45}
    >
      <group
        ref={groupRef}
        onClick={(e) => {
          e.stopPropagation();
          onTicketClick?.();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Holographic ticket slab */}
        <mesh geometry={extrudeGeo} castShadow>
          <meshPhysicalMaterial
            color="#1D1A3D"
            metalness={0.55}
            roughness={0.22}
            iridescence={1}
            iridescenceIOR={1.45}
            iridescenceThicknessRange={[180, 620]}
            clearcoat={1}
            clearcoatRoughness={0.14}
            emissive="#6C4DFF"
            emissiveIntensity={0.16}
          />
        </mesh>

        {/* Front printed ticket face */}
        <mesh geometry={frontGeo} position={[0, 0, 0.068]}>
          <meshPhysicalMaterial
            map={texture}
            roughness={0.25}
            metalness={0.2}
            iridescence={0.65}
            iridescenceIOR={1.35}
            clearcoat={0.8}
          />
        </mesh>

        {/* Back face with violet-to-amber sheen */}
        <mesh geometry={frontGeo} position={[0, 0, -0.068]} rotation={[0, Math.PI, 0]}>
          <meshPhysicalMaterial
            color="#14122B"
            metalness={0.65}
            roughness={0.2}
            iridescence={1}
            emissive="#FFB020"
            emissiveIntensity={0.08}
          />
        </mesh>

        {/* Rim neon accent halo */}
        <pointLight position={[0, 0.6, 1.5]} color="#8F7BFF" intensity={2.4} distance={6} />
        <pointLight position={[0.9, -1.1, 1.2]} color="#FFB020" intensity={1.8} distance={5} />
      </group>
    </Float>
  );
}

function VolumetricBeams() {
  return (
    <group position={[0, 1.2, -2.4]}>
      <mesh position={[-1.4, 0.4, 0]} rotation={[0.1, 0, -0.26]}>
        <coneGeometry args={[1.6, 7.5, 24, 1, true]} />
        <meshBasicMaterial
          color="#6C4DFF"
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[1.3, 0.4, -0.4]} rotation={[0.08, 0, 0.24]}>
        <coneGeometry args={[1.35, 7.2, 24, 1, true]} />
        <meshBasicMaterial
          color="#FFB020"
          transparent
          opacity={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

export default function HeroTicketScene(props: HeroTicketSceneProps) {
  return (
    <div className="relative h-[420px] w-full sm:h-[490px] lg:h-[540px]">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        aria-label="Interactive 3D event ticket preview"
      >
        <PerspectiveCamera makeDefault position={[0, 0, 6.2]} fov={40} />
        <AdaptiveDpr pixelated />
        <ambientLight intensity={0.5} color="#9A97B8" />
        <directionalLight position={[4, 5, 5]} intensity={1.6} color="#F4F3FF" />
        <spotLight
          position={[-4, 5, 3]}
          angle={0.5}
          penumbra={0.8}
          intensity={3.2}
          color="#6C4DFF"
        />
        <spotLight
          position={[4, -2, 3]}
          angle={0.5}
          penumbra={0.8}
          intensity={2.2}
          color="#FFB020"
        />

        <VolumetricBeams />

        {!props.reduceMotion && (
          <Sparkles
            count={65}
            scale={[7, 5, 4]}
            size={2.2}
            speed={0.35}
            opacity={0.65}
            color="#8F7BFF"
          />
        )}

        <TicketMesh {...props} />

        <Environment preset="night" />
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={0.55}
            luminanceThreshold={0.72}
            luminanceSmoothing={0.25}
            mipmapBlur
          />
          <Vignette eskil={false} offset={0.18} darkness={0.55} />
        </EffectComposer>
        <Preload all />
      </Canvas>
    </div>
  );
}

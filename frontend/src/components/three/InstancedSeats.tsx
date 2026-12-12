import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Seat } from '../../types';

interface InstancedSeatsProps {
  seats: Seat[];
  inspectedSeatId: string | null;
  selectedSeatIds: string[];
  highlightFrontRowUntil: number;
  nearbyHighlightIds: string[];
  pulsingSeatUntil: Record<string, number>;
  reduceMotion: boolean;
  onSelectSeat: (seat: Seat) => void;
}

const COLOR_AVAILABLE = new THREE.Color('#6C4DFF');
const COLOR_AVAILABLE_HOVER = new THREE.Color('#8F7BFF');
const COLOR_FRONT_HIGHLIGHT = new THREE.Color('#A999FF');
const COLOR_SELECTED = new THREE.Color('#FFB020');
const COLOR_BOOKED = new THREE.Color('#3A3858');
const COLOR_HELD_OTHER_LOW = new THREE.Color('#2F236E'); // ~40% violet
const COLOR_HELD_OTHER_HIGH = new THREE.Color('#6C4DFF');
const COLOR_NEARBY = new THREE.Color('#FFB020');

/**
 * Builds a single merged seat geometry (cushion + backrest) so up to 5,000 seats
 * render in a single WebGL draw call via InstancedMesh.
 */
function buildSeatGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Side profile of a sleek modern stadium seat facing -Z
  // Seat cushion + angled backrest
  shape.moveTo(-0.34, 0);
  shape.lineTo(0.32, 0);
  shape.lineTo(0.36, 0.72);
  shape.lineTo(0.22, 0.75);
  shape.lineTo(0.16, 0.22);
  shape.lineTo(-0.34, 0.22);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.66,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  geo.center();
  // Rotate so the seat faces -Z (toward stage) when rotationY = 0
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function InstancedSeats({
  seats,
  inspectedSeatId,
  selectedSeatIds,
  highlightFrontRowUntil,
  nearbyHighlightIds,
  pulsingSeatUntil,
  reduceMotion,
  onSelectSeat,
}: InstancedSeatsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const hoverAmountsRef = useRef<Float32Array>(new Float32Array(0));
  const seatsRef = useRef<Seat[]>(seats);
  const selectedSetRef = useRef<Set<string>>(new Set());
  const nearbySetRef = useRef<Set<string>>(new Set());
  const inspectedIdRef = useRef<string | null>(inspectedSeatId);
  const frontRowUntilRef = useRef(highlightFrontRowUntil);
  const pulseMapRef = useRef(pulsingSeatUntil);

  useEffect(() => {
    seatsRef.current = seats;
    selectedSetRef.current = new Set(selectedSeatIds);
    nearbySetRef.current = new Set(nearbyHighlightIds);
    inspectedIdRef.current = inspectedSeatId;
    frontRowUntilRef.current = highlightFrontRowUntil;
    pulseMapRef.current = pulsingSeatUntil;
  }, [
    seats,
    selectedSeatIds,
    nearbyHighlightIds,
    inspectedSeatId,
    highlightFrontRowUntil,
    pulsingSeatUntil,
  ]);

  const seatGeo = useMemo(() => buildSeatGeometry(), []);
  const seatMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.34,
        metalness: 0.28,
        emissive: new THREE.Color('#14122B'),
        emissiveIntensity: 0.35,
      }),
    [],
  );

  const ringGeo = useMemo(() => new THREE.RingGeometry(0.55, 0.72, 32), []);
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FFB020',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      seatGeo.dispose();
      seatMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    };
  }, [seatGeo, seatMat, ringGeo, ringMat]);

  // Resize hover interpolation buffer whenever seat count changes
  useEffect(() => {
    hoverAmountsRef.current = new Float32Array(seats.length);
  }, [seats.length]);

  const tempObj = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const list = seatsRef.current;
    if (!mesh || list.length === 0) return;

    const nowMs = Date.now();
    const elapsed = state.clock.elapsedTime;
    const heldPulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 4.2);
    const nearbyPulse = reduceMotion ? 0.7 : 0.5 + 0.5 * Math.sin(elapsed * 6.5);
    const frontRowHighlight = nowMs < frontRowUntilRef.current;
    const hoverArr = hoverAmountsRef.current;
    const selectedSet = selectedSetRef.current;
    const nearbySet = nearbySetRef.current;
    const pulseMap = pulseMapRef.current;
    const inspectedId = inspectedIdRef.current;
    const hoveredIdx = hoveredIndexRef.current;

    let inspectedSeat: Seat | null = null;

    for (let i = 0; i < list.length; i++) {
      const seat = list[i];
      const isHovered = hoveredIdx === i;
      const isInspected = inspectedId === seat._id;
      const isSelected = selectedSet.has(seat._id);
      const isNearby = nearbySet.has(seat._id);

      if (isInspected) inspectedSeat = seat;

      // Smooth hover lift without React re-renders
      const targetHover = isHovered || isInspected ? 1 : 0;
      const currHover = hoverArr[i] ?? 0;
      const nextHover = reduceMotion
        ? targetHover
        : THREE.MathUtils.lerp(currHover, targetHover, Math.min(1, delta * 14));
      hoverArr[i] = nextHover;

      const scaleBoost = isSelected ? 1.12 : 1 + nextHover * 0.1;
      const liftY = nextHover * 0.18 + (isSelected ? 0.12 : 0);

      tempObj.position.set(seat.x, seat.y + 0.36 + liftY, seat.z);
      tempObj.rotation.set(0, seat.rotationY, 0);
      tempObj.scale.setScalar(scaleBoost);
      tempObj.updateMatrix();
      mesh.setMatrixAt(i, tempObj.matrix);

      // Strict 3-colour palette per seat status
      if (isSelected || (seat.status === 'held' && seat.isMine)) {
        tempColor.copy(COLOR_SELECTED);
      } else if (seat.status === 'booked') {
        tempColor.copy(COLOR_BOOKED);
      } else if (seat.status === 'held') {
        // Held by someone else: violet at 40% with a pulse
        tempColor.lerpColors(COLOR_HELD_OTHER_LOW, COLOR_HELD_OTHER_HIGH, heldPulse * 0.55);
      } else if (isNearby) {
        tempColor.lerpColors(COLOR_AVAILABLE_HOVER, COLOR_NEARBY, nearbyPulse);
      } else if (frontRowHighlight && seat.section === 'Front Row') {
        tempColor.copy(COLOR_FRONT_HIGHLIGHT);
      } else {
        tempColor.lerpColors(COLOR_AVAILABLE, COLOR_AVAILABLE_HOVER, nextHover);
      }

      // Live Socket.IO change pulse
      const socketPulseEnd = pulseMap[seat._id];
      if (socketPulseEnd && nowMs < socketPulseEnd && !reduceMotion) {
        const flash = 0.5 + 0.5 * Math.sin(elapsed * 12);
        tempColor.lerp(COLOR_SELECTED, flash * 0.35);
      }

      mesh.setColorAt(i, tempColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // Pulsing amber ring under inspected / selected seat
    const ring = ringRef.current;
    if (ring) {
      const targetSeat =
        inspectedSeat ??
        (selectedSet.size > 0
          ? list.find((s) => selectedSet.has(s._id)) ?? null
          : null);
      if (targetSeat) {
        ring.visible = true;
        ring.position.set(targetSeat.x, targetSeat.y + 0.06, targetSeat.z);
        const pulseScale = reduceMotion ? 1 : 1 + 0.16 * Math.sin(elapsed * 4.5);
        ring.scale.setScalar(pulseScale);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = reduceMotion ? 0.85 : 0.6 + 0.3 * Math.sin(elapsed * 4.5);
      } else {
        ring.visible = false;
      }
    }
  });

  function handlePointerMove(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    if (hoveredIndexRef.current !== e.instanceId) {
      hoveredIndexRef.current = e.instanceId;
      document.body.style.cursor = 'pointer';
    }
  }

  function handlePointerOut() {
    hoveredIndexRef.current = null;
    document.body.style.cursor = 'auto';
  }

  function handleClick(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const seat = seatsRef.current[e.instanceId];
    if (seat) onSelectSeat(seat);
  }

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[seatGeo, seatMat, Math.max(seats.length, 1)]}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
        frustumCulled={false}
      />
      <mesh
        ref={ringRef}
        geometry={ringGeo}
        material={ringMat}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      />
    </group>
  );
}

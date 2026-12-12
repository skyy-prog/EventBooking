import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraPreset } from '../../store/useSeatStore';
import type { Seat, VenueLayoutConfig } from '../../types';

interface CameraRigProps {
  layout: VenueLayoutConfig;
  preset: CameraPreset;
  trigger: number;
  inspectedSeat: Seat | null;
  viewFromSeatMode: boolean;
  reduceMotion: boolean;
  onExit360?: () => void;
}

export function CameraRig({
  layout,
  preset,
  trigger,
  inspectedSeat,
  viewFromSeatMode,
  reduceMotion,
}: CameraRigProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const lookAnglesRef = useRef({ yaw: 0, pitch: 0.04 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const stageZ = layout.stage.z;
  const stageY = layout.stage.elevation + 1.8;

  const flyTo = (
    pos: [number, number, number],
    target: [number, number, number],
    duration = 1.05,
  ) => {
    const controls = controlsRef.current;
    tweenRef.current?.kill();

    if (reduceMotion) {
      camera.position.set(...pos);
      if (controls) {
        controls.target.set(...target);
        controls.update();
      } else {
        camera.lookAt(...target);
      }
      return;
    }

    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls ? controls.target.x : target[0],
      ty: controls ? controls.target.y : target[1],
      tz: controls ? controls.target.z : target[2],
    };

    tweenRef.current = gsap.to(state, {
      px: pos[0],
      py: pos[1],
      pz: pos[2],
      tx: target[0],
      ty: target[1],
      tz: target[2],
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        if (controls) {
          controls.target.set(state.tx, state.ty, state.tz);
          controls.update();
        }
      },
    });
  };

  // Preset camera transitions ("Front row", "Centre", "Balcony", "Top view", "Reset")
  useEffect(() => {
    if (viewFromSeatMode) return;
    const frontSection = layout.sections[0];
    const lastSection = layout.sections[layout.sections.length - 1];
    const frontR = frontSection?.baseRadius ?? 10;
    const maxR = lastSection
      ? lastSection.baseRadius + lastSection.rows * lastSection.rowSpacing
      : 42;
    const maxElev = lastSection
      ? lastSection.baseElevation + lastSection.rows * lastSection.elevationStep
      : 16;

    switch (preset) {
      case 'frontRow':
        flyTo(
          [0, (frontSection?.baseElevation ?? 0.4) + 3.2, stageZ + frontR + 4.5],
          [0, stageY, stageZ],
          1.15,
        );
        break;
      case 'centre':
        flyTo([0, maxElev * 0.45 + 6, stageZ + maxR * 0.65], [0, stageY, stageZ + 4], 1.0);
        break;
      case 'balcony':
        flyTo(
          [0, maxElev + 5.5, stageZ + maxR + 5],
          [0, stageY, stageZ + 2],
          1.1,
        );
        break;
      case 'top':
        flyTo([0, maxR * 1.45 + 18, stageZ + maxR * 0.55], [0, 0, stageZ + maxR * 0.45], 1.0);
        break;
      case 'reset':
      default:
        flyTo(
          [maxR * 0.42, maxElev * 0.72 + 12, stageZ + maxR + 14],
          [0, stageY * 0.7, stageZ + maxR * 0.32],
          1.0,
        );
        break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, trigger]);

  // Ease gently toward clicked seat when inspecting (and not in 360 mode)
  useEffect(() => {
    if (!inspectedSeat || viewFromSeatMode) return;
    const dirX = inspectedSeat.x;
    const dirZ = inspectedSeat.z - stageZ;
    const len = Math.max(Math.hypot(dirX, dirZ), 1);
    const nx = dirX / len;
    const nz = dirZ / len;
    flyTo(
      [
        inspectedSeat.x + nx * 6.5,
        inspectedSeat.y + 4.6,
        inspectedSeat.z + nz * 6.5,
      ],
      [inspectedSeat.x, inspectedSeat.y + 0.6, inspectedSeat.z],
      0.85,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectedSeat?._id, viewFromSeatMode]);

  // Enter "View from seat" 360 mode: move to eye height and face the stage
  useEffect(() => {
    if (!viewFromSeatMode || !inspectedSeat) return;
    tweenRef.current?.kill();

    const eyePos = new THREE.Vector3(
      inspectedSeat.x,
      inspectedSeat.y + 1.25,
      inspectedSeat.z,
    );
    const toStageYaw = Math.atan2(-inspectedSeat.x, stageZ - inspectedSeat.z);
    lookAnglesRef.current = { yaw: toStageYaw, pitch: 0.04 };

    if (reduceMotion) {
      camera.position.copy(eyePos);
      return;
    }

    gsap.to(camera.position, {
      x: eyePos.x,
      y: eyePos.y,
      z: eyePos.z,
      duration: 0.9,
      ease: 'power3.inOut',
    });
  }, [viewFromSeatMode, inspectedSeat, stageZ, camera, reduceMotion]);

  // Pointer drag + optional gyroscope look-around in 360 mode
  useEffect(() => {
    if (!viewFromSeatMode) return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      lookAnglesRef.current.yaw -= dx * 0.0045;
      lookAnglesRef.current.pitch = THREE.MathUtils.clamp(
        lookAnglesRef.current.pitch + dy * 0.004,
        -Math.PI * 0.35,
        Math.PI * 0.35,
      );
    };
    const onPointerUp = () => {
      dragRef.current.active = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let lastBeta: number | null = null;
    let lastGamma: number | null = null;
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      if (lastBeta !== null && lastGamma !== null) {
        lookAnglesRef.current.yaw -= (e.gamma - lastGamma) * 0.012;
        lookAnglesRef.current.pitch = THREE.MathUtils.clamp(
          lookAnglesRef.current.pitch + (e.beta - lastBeta) * 0.01,
          -Math.PI * 0.35,
          Math.PI * 0.35,
        );
      }
      lastBeta = e.beta;
      lastGamma = e.gamma;
    };
    window.addEventListener('deviceorientation', onOrientation);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [viewFromSeatMode, gl.domElement]);

  useFrame(() => {
    if (!viewFromSeatMode) return;
    const { yaw, pitch } = lookAnglesRef.current;
    const lookTarget = new THREE.Vector3(
      camera.position.x + Math.sin(yaw) * Math.cos(pitch) * 10,
      camera.position.y + Math.sin(pitch) * 10,
      camera.position.z + Math.cos(yaw) * Math.cos(pitch) * 10,
    );
    camera.lookAt(lookTarget);
  });

  if (viewFromSeatMode) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={6}
      maxDistance={98}
      minPolarAngle={0.14}
      maxPolarAngle={Math.PI * 0.47}
    />
  );
}

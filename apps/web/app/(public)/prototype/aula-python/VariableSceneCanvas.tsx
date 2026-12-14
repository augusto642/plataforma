'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import styles from './aula-python.module.css';

type Phase = 'valor' | 'saida' | 'concluida';

export default function VariableSceneCanvas({ visible, playId, onPhaseChange, onUnavailable, onReady }: {
  visible: boolean;
  playId: number;
  onPhaseChange: (phase: Phase) => void;
  onUnavailable: (value: boolean) => void;
  onReady: (value: boolean) => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const replay = useRef<(() => void) | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const container = mount.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setUnavailable(true);
      onUnavailable(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
    camera.position.set(0, 3.2, 10.5);
    camera.lookAt(0, 0.2, 0);
    scene.add(new THREE.AmbientLight(0xc9bdff, 1.8));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 7, 5);
    scene.add(light);
    const world = new THREE.Group();
    scene.add(world);
    const textures: THREE.CanvasTexture[] = [];
    const makeTexture = (draw: (context: CanvasRenderingContext2D) => void) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 320;
      const context = canvas.getContext('2d');
      if (!context) return null;
      draw(context);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      return texture;
    };

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.35, 3.55, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: 0x141b32, metalness: 0.55, roughness: 0.35 }),
    );
    platform.position.y = -0.5;
    world.add(platform);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(3.31, 0.035, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x8257e5 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.35;
    world.add(rim);

    const variable = new THREE.Group();
    variable.position.set(-1.85, 0.7, 0);
    world.add(variable);
    const variableBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.85, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x7653c8, metalness: 0.3, roughness: 0.34 }),
    );
    variable.add(variableBody);
    const variableTexture = makeTexture((context) => {
      context.fillStyle = '#17132c';
      context.fillRect(0, 0, 512, 320);
      context.fillStyle = '#443073';
      context.fillRect(0, 0, 512, 75);
      context.fillStyle = '#e5dcff';
      context.font = 'bold 35px sans-serif';
      context.fillText('VARIÁVEL', 28, 50);
      context.fillStyle = '#c9b8ff';
      context.font = 'bold 46px monospace';
      context.fillText('nome', 28, 143);
      context.fillStyle = '#103c31';
      context.fillRect(25, 173, 462, 112);
      context.fillStyle = '#baffd8';
      context.font = 'bold 72px monospace';
      context.fillText('"Ana"', 50, 254);
    });
    if (variableTexture) {
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(2.16, 1.6),
        new THREE.MeshBasicMaterial({ map: variableTexture }),
      );
      face.position.z = 0.215;
      variable.add(face);
    }
    const variableBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.4, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: 0x443070, metalness: 0.4, roughness: 0.4 }),
    );
    variableBase.position.set(-1.85, -0.34, 0);
    world.add(variableBase);

    const path = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.85, 0.7, 0.7),
      new THREE.Vector3(0, 2.4, 0.8),
      new THREE.Vector3(1.75, 0.85, 0.3),
    );
    const trail = new THREE.Mesh(
      new THREE.TubeGeometry(path, 40, 0.014, 6, false),
      new THREE.MeshBasicMaterial({ color: 0x7b74bf, transparent: true, opacity: 0.45 }),
    );
    world.add(trail);
    const travellingValue = new THREE.Group();
    const travellingBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.48, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x04d361, emissive: 0x008341, emissiveIntensity: 0.5 }),
    );
    travellingValue.add(travellingBody);
    const travellingTexture = makeTexture((context) => {
      context.fillStyle = '#087d48';
      context.fillRect(0, 0, 512, 320);
      context.fillStyle = '#ffffff';
      context.font = 'bold 160px monospace';
      context.fillText('Ana', 107, 215);
    });
    if (travellingTexture) {
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.85, 0.43),
        new THREE.MeshBasicMaterial({ map: travellingTexture }),
      );
      face.position.z = 0.061;
      travellingValue.add(face);
    }
    travellingValue.visible = false;
    world.add(travellingValue);

    const monitor = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 1.9, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x4b5877, metalness: 0.55, roughness: 0.28 }),
    );
    monitor.position.set(1.75, 0.85, 0);
    world.add(monitor);
    const output = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.56),
      new THREE.MeshStandardMaterial({ color: 0x075238, emissive: 0x04a958, emissiveIntensity: 0.55, roughness: 0.5 }),
    );
    output.position.set(1.75, 0.85, 0.151);
    world.add(output);
    const screenTexture = makeTexture((context) => {
      context.fillStyle = '#0b1521';
      context.fillRect(0, 0, 512, 320);
      context.fillStyle = '#1b3042';
      context.fillRect(0, 0, 512, 56);
      context.fillStyle = '#85a6b8';
      context.font = 'bold 29px sans-serif';
      context.fillText('SAÍDA DO PROGRAMA', 23, 39);
      context.fillStyle = '#58df98';
      context.font = 'bold 70px monospace';
      context.fillText('>', 25, 200);
      context.fillStyle = '#f1fff8';
      context.fillText('Ana', 95, 200);
    });
    let screenText: THREE.Mesh | null = null;
    if (screenTexture) {
      screenText = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 1.51),
        new THREE.MeshBasicMaterial({ map: screenTexture }),
      );
      screenText.position.set(1.75, 0.85, 0.155);
      world.add(screenText);
    }
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.52, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.4 }),
    );
    stand.position.set(1.75, -0.18, 0);
    world.add(stand);
    const standBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.12, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.4 }),
    );
    standBase.position.set(1.75, -0.39, 0.1);
    world.add(standBase);
    const keyboard = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.09, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x465573, metalness: 0.35, roughness: 0.45 }),
    );
    keyboard.position.set(1.75, -0.31, 1.05);
    world.add(keyboard);
    for (let row = 0; row < 2; row++) {
      for (let column = 0; column < 7; column++) {
        const key = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.035, 0.17),
          new THREE.MeshStandardMaterial({ color: 0x91a3c4, roughness: 0.55 }),
        );
        key.position.set(0.98 + column * 0.25, -0.25, 0.9 + row * 0.23);
        world.add(key);
      }
    }

    let frame = 0;
    let stopped = false;
    const outputMaterial = output.material;
    const render = () => renderer.render(scene, camera);
    const finish = () => {
      cancelAnimationFrame(frame);
      travellingValue.visible = false;
      variable.scale.setScalar(1);
      outputMaterial.color.setHex(0x075238);
      outputMaterial.emissive.setHex(0x04a958);
      if (screenText) screenText.visible = true;
      render();
      onPhaseChange('concluida');
    };
    replay.current = () => {
      cancelAnimationFrame(frame);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
        finish();
        return;
      }
      if (screenText) screenText.visible = false;
      outputMaterial.color.setHex(0x101727);
      outputMaterial.emissive.setHex(0x000000);
      onPhaseChange('valor');
      const start = performance.now();
      let lastPhase: Phase = 'valor';
      const animate = (now: number) => {
        if (stopped) return;
        const elapsed = now - start;
        const phase: Phase = elapsed < 1000 ? 'valor' : elapsed < 3000 ? 'saida' : 'concluida';
        if (phase !== lastPhase) {
          lastPhase = phase;
          onPhaseChange(phase);
        }
        if (phase === 'concluida') {
          finish();
          return;
        }
        variable.scale.setScalar(phase === 'valor' ? 1 + 0.035 * Math.sin(elapsed / 180) : 1);
        travellingValue.visible = phase === 'saida';
        if (phase === 'saida') {
          const progress = (elapsed - 1000) / 2000;
          travellingValue.position.copy(path.getPoint(progress));
          travellingValue.rotation.z = Math.sin(progress * Math.PI) * 0.12;
        }
        render();
        frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    };
    const handleVisibility = () => {
      if (document.hidden) finish();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      camera.position.z = camera.aspect < 1.4 ? 10.3 : 9.5;
      camera.lookAt(0, 0.2, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    onReady(true);
    const contextLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      replay.current = null;
      setUnavailable(true);
      onUnavailable(true);
      onPhaseChange('concluida');
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      replay.current = null;
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onPhaseChange, onUnavailable, onReady]);

  useEffect(() => {
    if (visible) replay.current?.();
  }, [visible, playId]);

  return <>
    <div className={styles.scene3dCanvas} ref={mount} aria-hidden="true" />
    {unavailable && <span className={styles.scene3dUnavailable} role="status">Ilustração 3D indisponível neste dispositivo. A explicação continua disponível abaixo.</span>}
  </>;
}

'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import styles from './lesson.module.css';

export default function ConceptScene({ count, active, onUnavailable }: {
  count: number;
  active: number;
  onUnavailable: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const setActive = useRef<((index: number) => void) | null>(null);
  const current = useRef(active);
  current.current = active;

  useEffect(() => {
    const container = mount.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onUnavailable();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xcabaff, 2));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 6, 8);
    scene.add(light);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(count * 1.15 + 1, 0.15, 2),
      new THREE.MeshStandardMaterial({ color: 0x171d36, metalness: 0.25, roughness: 0.5 }));
    scene.add(floor);
    const digitSegments = [
      [1, 2], [0, 1, 3, 4, 6], [0, 1, 2, 3, 6],
      [1, 2, 3, 5], [0, 2, 3, 5, 6],
    ];
    const bars = [
      [0, 0.22, 0.22, 0.04], [0.11, 0.11, 0.04, 0.18],
      [0.11, -0.11, 0.04, 0.18], [0, 0, 0.22, 0.04],
      [-0.11, -0.11, 0.04, 0.18], [-0.11, 0.11, 0.04, 0.18], [0, -0.22, 0.22, 0.04],
    ];
    const blocks = Array.from({ length: count }, (_, index) => {
      const material = new THREE.MeshStandardMaterial({ color: 0x6546ad, roughness: 0.35, metalness: 0.2 });
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), material);
      block.position.set((index - (count - 1) / 2) * 1.15, 0.54, 0);
      for (const segment of digitSegments[index]) {
        const [x, y, width, height] = bars[segment];
        const bar = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        bar.position.set(x, y, 0.42);
        block.add(bar);
      }
      scene.add(block);
      return block;
    });
    let frame = 0;
    const render = () => renderer.render(scene, camera);
    const resize = () => {
      if (!container.clientWidth || !container.clientHeight) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      const halfWidth = (count * 1.15 + 1) / 2;
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const distance = Math.max(4, halfWidth / (Math.tan(halfFov) * camera.aspect) + 1);
      camera.position.set(0, distance * 0.42, distance);
      camera.lookAt(0, 0.4, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight, false);
      render();
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (index: number) => {
      cancelAnimationFrame(frame);
      const starts = blocks.map((block) => block.position.y);
      const start = performance.now();
      const tick = (now: number) => {
        const progress = reducedMotion.matches ? 1 : Math.min((now - start) / 450, 1);
        const ease = 1 - (1 - progress) ** 3;
        blocks.forEach((block, position) => {
          block.position.y = THREE.MathUtils.lerp(starts[position], position === index ? 1 : 0.54, ease);
          block.material.color.setHex(position === index ? 0x04d361 : 0x6546ad);
          block.material.emissive.setHex(position === index ? 0x075c31 : 0);
        });
        render();
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    setActive.current = update;
    resize();
    update(current.current);

    return () => {
      setActive.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      floor.geometry.dispose();
      floor.material.dispose();
      blocks.forEach((block) => {
        block.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            (object.material as THREE.Material).dispose();
          }
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [count, onUnavailable]);

  useEffect(() => { setActive.current?.(active); }, [active]);

  return <div ref={mount} className={styles.conceptScene} aria-hidden="true" />;
}

'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import styles from './aula-viva.module.css';

const COLORS = [0x8257e5, 0x04d361, 0x38bdf8, 0xffa116, 0xf75a68];
const SPACING = 1.25;
const BLOCK = 0.86;
const STACK_GAP = 2.2;
const MAX_HEIGHT = 3.2;
const FLIGHT_MS = 650;
const LIFT = 0.2;
const LABEL_GAP = 0.4;

interface StageState {
  listReady: boolean;
  current: number;
  visited: number;
  total: number | null;
}

interface Tween {
  object: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  start: number;
  duration: number;
  arc: number;
}

interface Stage {
  build: (values: number[]) => void;
  apply: (state: StageState) => void;
}

function drawLabel(canvas: HTMLCanvasElement, text: string, color: string) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = 'rgba(9, 12, 20, 0.9)';
  context.strokeStyle = color;
  context.lineWidth = 4;
  context.beginPath();
  if (typeof context.roundRect === 'function') context.roundRect(4, 4, width - 8, height - 8, 18);
  else context.rect(4, 4, width - 8, height - 8);
  context.fill();
  context.stroke();
  context.fillStyle = color;
  context.font = `700 ${Math.round(height * 0.5)}px ui-monospace, Consolas, monospace`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, width / 2, height / 2 + 2);
}

/**
 * Bancada 3D da simulação: cada item da lista é um bloco cuja altura representa
 * o valor. Ao ser somado, uma cópia do bloco voa para a pilha `total`; a lista
 * permanece intacta. Apenas ilustra o passo recebido: não executa código.
 */
export default function StackScene({ valuesKey, listReady, current, visited, total, onUnavailable }: {
  /** Valores da lista separados por vírgula ("12,8,5"). */
  valuesKey: string;
  listReady: boolean;
  current: number;
  visited: number;
  total: number | null;
  onUnavailable: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);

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
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    scene.add(new THREE.AmbientLight(0xd6ccff, 1.7));
    const light = new THREE.DirectionalLight(0xffffff, 2.6);
    light.position.set(4, 8, 6);
    scene.add(light);
    const content = new THREE.Group();
    scene.add(content);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let tweens: Tween[] = [];
    let span = 4;
    let values: number[] = [];
    let heights: number[] = [];
    let slots: number[] = [];
    let stackX = 0;
    let blocks: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[] = [];
    let copies: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[] = [];
    let valueLabels: THREE.Sprite[] = [];
    let pointer: THREE.Sprite | null = null;
    let totalLabel: THREE.Sprite | null = null;
    let totalCanvas: HTMLCanvasElement | null = null;
    let totalText = '';

    const render = () => renderer.render(scene, camera);

    const fitCamera = () => {
      const { clientWidth, clientHeight } = container;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      const vertical = THREE.MathUtils.degToRad(camera.fov) / 2;
      const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
      const distance = Math.max((span / 2 + 1.2) / Math.tan(horizontal), (MAX_HEIGHT / 2 + 1.25) / Math.tan(vertical)) + 0.4;
      camera.position.set(0, 2.1 + distance * 0.18, distance);
      camera.lookAt(0, MAX_HEIGHT / 2 - 0.4, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      render();
    };

    const disposeContent = () => {
      content.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        } else if (object instanceof THREE.Sprite) {
          object.material.map?.dispose();
          object.material.dispose();
        }
      });
      content.clear();
    };

    const makeSprite = (text: string, color: string, width: number, height: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * 220);
      canvas.height = Math.round(height * 220);
      drawLabel(canvas, text, color);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
      sprite.scale.set(width, height, 1);
      sprite.renderOrder = 2;
      content.add(sprite);
      return { sprite, canvas };
    };

    const settle = () => {
      cancelAnimationFrame(frame);
      tweens.forEach((tween) => tween.object.position.copy(tween.to));
      tweens = [];
    };

    const tick = (now: number) => {
      tweens = tweens.filter((tween) => {
        const progress = Math.min((now - tween.start) / tween.duration, 1);
        const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
        tween.object.position.lerpVectors(tween.from, tween.to, eased);
        tween.object.position.y += Math.sin(Math.PI * progress) * tween.arc;
        return progress < 1;
      });
      render();
      if (tweens.length) frame = requestAnimationFrame(tick);
    };

    const moveTo = (object: THREE.Object3D, to: THREE.Vector3, duration: number, arc = 0) => {
      if (object.position.distanceTo(to) < 0.001) return;
      tweens.push({ object, from: object.position.clone(), to, start: performance.now(), duration, arc });
    };

    const build = (next: number[]) => {
      settle();
      disposeContent();
      values = next;
      const count = values.length;
      const sum = values.reduce((acc, value) => acc + value, 0);
      const unit = MAX_HEIGHT / Math.max(sum, 24);
      heights = values.map((value) => value * unit);
      const rowWidth = Math.max(count - 1, 0) * SPACING;
      span = rowWidth + STACK_GAP;
      slots = values.map((_, index) => -span / 2 + index * SPACING);
      stackX = span / 2;
      const rowCenter = -span / 2 + rowWidth / 2;

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(span + 2.4, 0.12, 2.4),
        new THREE.MeshStandardMaterial({ color: 0x141b32, metalness: 0.5, roughness: 0.4 }),
      );
      floor.position.y = -0.06;
      content.add(floor);
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(rowWidth + 1.25, 0.04, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x2a1f4a, roughness: 0.6 }),
      );
      tray.position.set(rowCenter, 0.02, 0);
      content.add(tray);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.04, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x0f3a2a, roughness: 0.6 }),
      );
      pad.position.set(stackX, 0.02, 0);
      content.add(pad);

      blocks = [];
      copies = [];
      valueLabels = [];
      values.forEach((value, index) => {
        const geometry = new THREE.BoxGeometry(BLOCK, heights[index], BLOCK);
        const color = COLORS[index % COLORS.length];
        const block = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15, transparent: true }));
        block.position.set(slots[index], heights[index] / 2, 0);
        content.add(block);
        blocks.push(block);
        const copy = new THREE.Mesh(geometry.clone(), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 }));
        copy.visible = false;
        content.add(copy);
        copies.push(copy);
        const label = makeSprite(String(value), '#f4f4f5', 0.78, 0.48).sprite;
        label.position.set(slots[index], heights[index] + LABEL_GAP, 0);
        valueLabels.push(label);
      });

      makeSprite(count ? 'precos' : 'precos (vazia)', '#c4b5fd', count ? 1.3 : 2.4, 0.42).sprite.position.set(rowCenter, -0.45, 1.25);
      pointer = makeSprite('preco', '#c4b5fd', 1.15, 0.42).sprite;
      pointer.visible = false;
      const totalSprite = makeSprite('total', '#8cf0b7', 2.05, 0.5);
      totalLabel = totalSprite.sprite;
      totalCanvas = totalSprite.canvas;
      totalText = '';
      fitCamera();
    };

    const apply = (state: StageState) => {
      settle();
      const still = reducedMotion.matches || document.hidden;
      let stackHeight = 0;
      values.forEach((_, index) => {
        const block = blocks[index];
        const isCurrent = index === state.current;
        const added = index < state.visited;
        block.material.opacity = !state.listReady ? 0.25 : added && !isCurrent ? 0.5 : 1;
        block.material.emissive.setHex(isCurrent ? COLORS[index % COLORS.length] : 0x000000);
        block.material.emissiveIntensity = isCurrent ? 0.45 : 0;
        const blockY = heights[index] / 2 + (isCurrent ? LIFT : 0);
        moveTo(block, new THREE.Vector3(slots[index], blockY, 0), 220);
        valueLabels[index].position.y = heights[index] + LABEL_GAP + (isCurrent ? LIFT : 0);
        valueLabels[index].material.opacity = state.listReady ? 1 : 0.35;

        const copy = copies[index];
        if (added) {
          const target = new THREE.Vector3(stackX, stackHeight + heights[index] / 2, 0);
          if (!copy.visible) {
            copy.visible = true;
            copy.position.set(slots[index], blockY, 0);
            moveTo(copy, target, FLIGHT_MS, 1.1);
          } else {
            copy.position.copy(target);
          }
          stackHeight += heights[index];
        } else {
          copy.visible = false;
        }
      });

      if (pointer) {
        pointer.visible = state.current >= 0;
        if (state.current >= 0) pointer.position.set(slots[state.current], heights[state.current] + LABEL_GAP + LIFT + 0.52, 0);
      }
      if (totalLabel && totalCanvas) {
        const text = state.total === null ? 'total' : `total = ${state.total}`;
        if (text !== totalText) {
          totalText = text;
          drawLabel(totalCanvas, text, '#8cf0b7');
          if (totalLabel.material.map) totalLabel.material.map.needsUpdate = true;
        }
        totalLabel.material.opacity = state.total === null ? 0.45 : 1;
        moveTo(totalLabel, new THREE.Vector3(stackX, stackHeight + LABEL_GAP, 0), FLIGHT_MS);
      }

      if (still) {
        settle();
        render();
      } else {
        frame = requestAnimationFrame(tick);
      }
    };

    stage.current = { build, apply };
    const observer = new ResizeObserver(fitCamera);
    observer.observe(container);
    const contextLost = (event: Event) => {
      event.preventDefault();
      settle();
      stage.current = null;
      onUnavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);

    return () => {
      settle();
      stage.current = null;
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      disposeContent();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onUnavailable]);

  useEffect(() => {
    stage.current?.build(valuesKey ? valuesKey.split(',').map(Number) : []);
  }, [valuesKey]);

  useEffect(() => {
    stage.current?.apply({ listReady, current, visited, total });
  }, [valuesKey, listReady, current, visited, total]);

  return <div className={styles.scene3d} ref={mount} aria-hidden="true" />;
}

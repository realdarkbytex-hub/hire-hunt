'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Interactive 3D spatial backdrop using Three.js WebGL with damped pointer parallax.
 * Renders a static frame when prefers-reduced-motion is enabled and cleans up GPU resources on unmount.
 */
export function ThreeHeroCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let rafId = 0;
    let observer: ResizeObserver | null = null;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    try {
      const width = container.clientWidth || 800;
      const height = container.clientHeight || 520;

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0.15, 6.2);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';

      const group = new THREE.Group();
      scene.add(group);

      // Ambient and accent lights
      const ambientLight = new THREE.AmbientLight(0xc9c2e3, 0.7);
      const keyLight = new THREE.DirectionalLight(0x8b7cc7, 1.4);
      keyLight.position.set(4, 4, 5);
      const rimLight = new THREE.DirectionalLight(0x2f6bff, 1.1);
      rimLight.position.set(-4, -2, 3);
      scene.add(ambientLight, keyLight, rimLight);

      // Central geodesic neural sphere wireframe
      const icoGeo = new THREE.IcosahedronGeometry(1.55, 2);
      const icoMat = new THREE.MeshBasicMaterial({
        color: 0x8b7cc7,
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      });
      geometries.push(icoGeo);
      materials.push(icoMat);
      const coreMesh = new THREE.Mesh(icoGeo, icoMat);
      group.add(coreMesh);

      // Inner luminous glass core
      const innerGeo = new THREE.SphereGeometry(0.95, 32, 32);
      const innerMat = new THREE.MeshStandardMaterial({
        color: 0x2a1e4d,
        emissive: 0x5a3b8c,
        emissiveIntensity: 0.45,
        metalness: 0.35,
        roughness: 0.35,
        transparent: true,
        opacity: 0.55,
      });
      geometries.push(innerGeo);
      materials.push(innerMat);
      const innerSphere = new THREE.Mesh(innerGeo, innerMat);
      group.add(innerSphere);

      // Orbital rings
      const ringGeo1 = new THREE.TorusGeometry(2.25, 0.014, 16, 120);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: 0x2f6bff,
        transparent: true,
        opacity: 0.35,
      });
      geometries.push(ringGeo1);
      materials.push(ringMat1);
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.x = Math.PI / 2.6;
      ring1.rotation.y = 0.25;
      group.add(ring1);

      const ringGeo2 = new THREE.TorusGeometry(2.7, 0.01, 16, 120);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0xc9c2e3,
        transparent: true,
        opacity: 0.2,
      });
      geometries.push(ringGeo2);
      materials.push(ringMat2);
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.x = -Math.PI / 3.2;
      ring2.rotation.y = -0.35;
      group.add(ring2);

      // Particle field
      const particleCount = 240;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const radius = 2.6 + ((i * 73) % 100) / 38;
        const theta = ((i * 137.5) % 360) * (Math.PI / 180);
        const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
        positions[i * 3 + 2] = radius * Math.cos(phi);
      }
      const particlesGeo = new THREE.BufferGeometry();
      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: 0xc9c2e3,
        size: 0.045,
        transparent: true,
        opacity: 0.65,
      });
      geometries.push(particlesGeo);
      materials.push(particlesMat);
      const particles = new THREE.Points(particlesGeo, particlesMat);
      group.add(particles);

      let targetPointerX = 0;
      let targetPointerY = 0;
      let currentPointerX = 0;
      let currentPointerY = 0;

      const onPointerMove = (event: PointerEvent) => {
        if (prefersReducedMotion) return;
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetPointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.5;
        targetPointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.35;
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const handleResize = () => {
        if (!container || !renderer || !camera) return;
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 520;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      observer = new ResizeObserver(handleResize);
      observer.observe(container);

      const renderFrame = (timeMs: number) => {
        if (!renderer || !scene || !camera) return;
        const t = timeMs * 0.00035;

        currentPointerX += (targetPointerX - currentPointerX) * 0.06;
        currentPointerY += (targetPointerY - currentPointerY) * 0.06;

        if (!prefersReducedMotion) {
          coreMesh.rotation.y = t * 0.8 + currentPointerX;
          coreMesh.rotation.x = t * 0.35 + currentPointerY;
          ring1.rotation.z = t * 0.6;
          ring2.rotation.z = -t * 0.45;
          particles.rotation.y = t * 0.25 - currentPointerX * 0.5;
          group.position.x = currentPointerX * 0.35;
          group.position.y = -currentPointerY * 0.25;
        }

        renderer.render(scene, camera);

        if (!prefersReducedMotion) {
          rafId = requestAnimationFrame(renderFrame);
        }
      };

      if (prefersReducedMotion) {
        renderFrame(0);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }

      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        if (rafId) cancelAnimationFrame(rafId);
        observer?.disconnect();
        geometries.forEach(g => g.dispose());
        materials.forEach(m => m.dispose());
        renderer?.dispose();
        if (renderer?.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      // Fallback cleanly to ambient CSS glow if WebGL is disabled
      return () => {
        observer?.disconnect();
      };
    }
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-85"
    />
  );
}

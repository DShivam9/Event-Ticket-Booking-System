import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function LiquidGlassBackdrop() {
  const containerRef = useRef(null);

  useEffect(() => {
    const containerElement = containerRef.current;
    if (!containerElement) {
      return undefined;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0, 7.5);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    containerElement.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x34d399, 2.4);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.0);
    rimLight.position.set(-5, -3, 4);
    scene.add(rimLight);

    // Subtle glowing orbs behind the glass to create real refraction depth.
    const emeraldOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.32 })
    );
    emeraldOrb.position.set(-2.4, 1.1, -2.5);
    scene.add(emeraldOrb);

    const cyanOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.25 })
    );
    cyanOrb.position.set(2.6, -1.2, -3.0);
    scene.add(cyanOrb);

    // Refractive liquid glass torus knot with organic vertex motion.
    const glassGeometry = new THREE.IcosahedronGeometry(2.05, 5);
    const basePositions = new Float32Array(
      glassGeometry.attributes.position.array
    );

    const liquidGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transmission: 0.94,
      opacity: 1,
      transparent: true,
      roughness: 0.08,
      metalness: 0.02,
      ior: 1.45,
      thickness: 1.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      attenuationColor: new THREE.Color(0x0f172a),
      attenuationDistance: 2.8,
    });

    const liquidGlassMesh = new THREE.Mesh(glassGeometry, liquidGlassMaterial);
    scene.add(liquidGlassMesh);

    const pointerTarget = { x: 0, y: 0 };
    const handlePointerMove = (event) => {
      pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 0.6;
      pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * -0.6;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const handleResize = () => {
      const width = window.innerWidth;
      const height = Math.max(window.innerHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener("resize", handleResize, { passive: true });

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animationFrameId = null;
    const clock = new THREE.Clock();

    const renderScene = () => {
      const elapsed = clock.getElapsedTime();
      const positionAttr = glassGeometry.attributes.position;

      for (let index = 0; index < positionAttr.count; index += 1) {
        const bx = basePositions[index * 3];
        const by = basePositions[index * 3 + 1];
        const bz = basePositions[index * 3 + 2];
        const wave =
          Math.sin(bx * 1.4 + elapsed * 0.9) *
          Math.cos(by * 1.4 + elapsed * 0.7) *
          0.11;
        const scale = 1 + wave;
        positionAttr.setXYZ(index, bx * scale, by * scale, bz * scale);
      }
      positionAttr.needsUpdate = true;
      glassGeometry.computeVertexNormals();

      liquidGlassMesh.rotation.y = elapsed * 0.14 + pointerTarget.x * 0.35;
      liquidGlassMesh.rotation.x = elapsed * 0.09 + pointerTarget.y * 0.35;

      emeraldOrb.position.y = 1.1 + Math.sin(elapsed * 0.6) * 0.35;
      cyanOrb.position.y = -1.2 + Math.cos(elapsed * 0.5) * 0.35;

      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(renderScene);
      }
    };

    renderScene();

    return () => {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);

      glassGeometry.dispose();
      liquidGlassMaterial.dispose();
      emeraldOrb.geometry.dispose();
      emeraldOrb.material.dispose();
      cyanOrb.geometry.dispose();
      cyanOrb.material.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === containerElement) {
        containerElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.12),_transparent_50%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.12),_transparent_45%)]"
    />
  );
}

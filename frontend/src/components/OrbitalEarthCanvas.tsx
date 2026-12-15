import { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import * as THREE from 'three';

function createNightEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep orbital night ocean & terrain base
  ctx.fillStyle = '#070D19';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle latitude/longitude graticule lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Stylized dark continent silhouettes (Eurasia, SE Asia, Africa, Americas, Australia)
  const continents: Array<Array<[number, number]>> = [
    // Eurasia + SE Asia
    [
      [480, 90], [600, 75], [760, 85], [880, 125], [840, 200],
      [790, 245], [760, 260], [720, 240], [670, 250], [620, 225],
      [560, 210], [500, 175], [475, 130],
    ],
    // Africa
    [
      [485, 195], [565, 205], [595, 265], [565, 365], [520, 385],
      [490, 315], [465, 245],
    ],
    // Australia
    [
      [810, 320], [890, 315], [910, 375], [845, 390], [805, 355],
    ],
    // North America
    [
      [120, 95], [275, 85], [320, 150], [260, 225], [205, 240],
      [155, 185], [110, 135],
    ],
    // South America
    [
      [255, 265], [325, 285], [345, 355], [295, 435], [265, 415], [250, 325],
    ],
  ];

  ctx.fillStyle = '#0D172A';
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
  ctx.lineWidth = 1.2;
  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Warm pale yellow urban night lights across landmasses
  const drawCityCluster = (cx: number, cy: number, spread: number, count: number, color: string) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * spread;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist * 0.65;
      const r = 0.7 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.25 + Math.random() * 0.55;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  drawCityCluster(525, 145, 42, 45, '#FDE68A'); // Europe
  drawCityCluster(660, 215, 45, 50, '#FDE68A'); // South Asia
  drawCityCluster(825, 175, 45, 55, '#FDE68A'); // East Asia
  drawCityCluster(235, 165, 55, 50, '#FDE68A'); // North America

  // Glowing orange/red thermal clusters along Vietnam & Southeast Asia (approx lon 104.6E -> x ~ 809, lat 20.8N -> y ~ 197)
  const seAsiaX = ((104.64 + 180) / 360) * canvas.width;
  const seAsiaY = ((90 - 20.84) / 180) * canvas.height;
  const radial = ctx.createRadialGradient(seAsiaX, seAsiaY, 2, seAsiaX, seAsiaY, 28);
  radial.addColorStop(0, 'rgba(239, 68, 68, 0.95)');
  radial.addColorStop(0.45, 'rgba(249, 115, 22, 0.55)');
  radial.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(seAsiaX, seAsiaY, 28, 0, Math.PI * 2);
  ctx.fill();

  drawCityCluster(seAsiaX, seAsiaY, 24, 24, '#FB923C');
  drawCityCluster(seAsiaX, seAsiaY, 10, 12, '#EF4444');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function OrbitalEarthCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll();

  // Scroll-Driven Orbital Choreography:
  // 0% (Hero): bottom horizon (y: 32vh, scale: 1, x: 0%)
  // 15%-45% (Feature Grid): rises smoothly to center backdrop (y: 2vh, scale: 1.08, x: 0%)
  // 45%-75% (Split Showcase): shifts right (x: 24%)
  // 75%-100% (Bottom CTA): returns center (x: 0%, y: 8vh, scale: 0.98)
  const yTransform = useTransform(scrollYProgress, [0, 0.25, 0.6, 0.9], ['28vh', '2vh', '4vh', '10vh']);
  const xTransform = useTransform(scrollYProgress, [0, 0.3, 0.55, 0.85], ['0%', '0%', '24%', '0%']);
  const scaleTransform = useTransform(scrollYProgress, [0, 0.28, 0.65, 1], [1.0, 1.08, 1.05, 0.98]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.4, 0.72, 0.88], [0.95, 0.42, 0.55, 0.35]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 4.1);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const earthGroup = new THREE.Group();
    // Tilt slightly to orient Southeast Asia toward camera
    earthGroup.rotation.y = -Math.PI * 0.85;
    earthGroup.rotation.x = 0.22;
    scene.add(earthGroup);

    const geometry = new THREE.SphereGeometry(1.45, 64, 64);
    const texture = createNightEarthTexture();
    const material = new THREE.MeshBasicMaterial({
      map: texture,
    });
    const earthMesh = new THREE.Mesh(geometry, material);
    earthGroup.add(earthMesh);

    // Custom GLSL Fresnel Atmospheric Rim Glow (#38BDF8 -> #34D399)
    const atmosphereGeometry = new THREE.SphereGeometry(1.53, 64, 64);
    const atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          vec3 skyColor = vec3(0.22, 0.74, 0.97);      // #38BDF8
          vec3 emeraldColor = vec3(0.20, 0.83, 0.60);  // #34D399
          vec3 glow = mix(skyColor, emeraldColor, clamp(vNormal.y * 0.5 + 0.5, 0.0, 1.0));
          gl_FragColor = vec4(glow, 1.0) * intensity * 1.15;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    earthGroup.add(atmosphereMesh);

    let frameId = 0;
    const animate = () => {
      earthMesh.rotation.y += 0.0015;
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      geometry.dispose();
      texture.dispose();
      material.dispose();
      atmosphereGeometry.dispose();
      atmosphereMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        y: yTransform,
        x: xTransform,
        scale: scaleTransform,
        opacity: opacityTransform,
      }}
      className="fixed inset-x-0 bottom-0 z-[2] h-[540px] pointer-events-none flex items-center justify-center"
    >
      {/* Radial ambient halo behind the globe */}
      <div
        className="absolute w-[620px] h-[620px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.16) 0%, rgba(52,211,153,0.10) 40%, rgba(4,7,13,0) 72%)',
        }}
      />
      <div ref={mountRef} className="w-full h-full pointer-events-none" />
    </motion.div>
  );
}

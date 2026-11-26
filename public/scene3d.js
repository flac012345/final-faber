/**
 * Motor Gráfico 3D Volumétrico e Interactivo — InfoMentor AI
 * Sin dependencias externas. Incluye:
 * 1. Escenario de fondo con grilla de horizonte en perspectiva 3D y partículas de profundidad.
 * 2. Visor 3D interactivo (rotación 360° por arrastre con inercia, iluminación direccional Lambert,
 *    ordenamiento de caras Painter's Algorithm y geometrías exclusivas por cada Skill).
 */

const SKILL_THEMES = {
  'code-analyzer': {
    label: 'HIPERCUBO ALGORITMICO 4D',
    primary: [59, 130, 246],
    secondary: [34, 211, 238],
    core: [147, 197, 253],
    lightPrimary: [29, 78, 216],
    lightSecondary: [2, 132, 199],
    lightCore: [15, 23, 42]
  },
  'sql-architect': {
    label: 'NUCLEO RELACIONAL MULTICAPA',
    primary: [16, 185, 129],
    secondary: [56, 189, 248],
    core: [110, 231, 183],
    lightPrimary: [5, 150, 105],
    lightSecondary: [3, 105, 161],
    lightCore: [15, 23, 42]
  },
  'test-engineer': {
    label: 'DOMO GEODESICO DE VERIFICACION',
    primary: [139, 92, 246],
    secondary: [99, 102, 241],
    core: [196, 181, 253],
    lightPrimary: [109, 40, 217],
    lightSecondary: [67, 56, 202],
    lightCore: [15, 23, 42]
  }
};

function rotate3D(p, rx, ry, rz) {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = p.x * cosY + z1 * sinY;
  const z2 = -p.x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  return {
    x: x2 * cosZ - y1 * sinZ,
    y: x2 * sinZ + y1 * cosZ,
    z: z2
  };
}

function computeNormal(a, b, c) {
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

function buildCubeMesh(halfSize) {
  const s = halfSize;
  const vertices = [
    { x: -s, y: -s, z: -s },
    { x: s, y: -s, z: -s },
    { x: s, y: s, z: -s },
    { x: -s, y: s, z: -s },
    { x: -s, y: -s, z: s },
    { x: s, y: -s, z: s },
    { x: s, y: s, z: s },
    { x: -s, y: s, z: s }
  ];
  const faces = [
    [0, 1, 2, 3],
    [4, 7, 6, 5],
    [0, 4, 5, 1],
    [2, 6, 7, 3],
    [0, 3, 7, 4],
    [1, 5, 6, 2]
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  return { vertices, faces, edges };
}

function buildHexPlatter(radius, yCenter, thickness) {
  const vertices = [];
  const topOffset = yCenter - thickness * 0.5;
  const botOffset = yCenter + thickness * 0.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    vertices.push({ x: Math.cos(a) * radius, y: topOffset, z: Math.sin(a) * radius });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    vertices.push({ x: Math.cos(a) * radius, y: botOffset, z: Math.sin(a) * radius });
  }
  const faces = [
    [0, 1, 2, 3, 4, 5],
    [11, 10, 9, 8, 7, 6]
  ];
  const edges = [];
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    faces.push([i, next, next + 6, i + 6]);
    edges.push([i, next], [i + 6, next + 6], [i, i + 6]);
  }
  return { vertices, faces, edges };
}

function buildIcosahedronMesh(radius) {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ];
  const vertices = raw.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return { x: (x / len) * radius, y: (y / len) * radius, z: (z / len) * radius };
  });
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];
  const edgeSet = new Set();
  const edges = [];
  for (const [a, b, c] of faces) {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([u, v]);
      }
    }
  }
  return { vertices, faces, edges };
}

function buildRing(segments, radius, tiltX, tiltZ) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const p = { x: Math.cos(t) * radius, y: 0, z: Math.sin(t) * radius };
    pts.push(rotate3D(p, tiltX, 0, tiltZ));
  }
  return pts;
}

/**
 * Fondo atmosférico 3D (grilla de perspectiva espacial + partículas de profundidad)
 */
export function initBackdrop3D(canvas) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let enabled = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let themeMode = 'dark';
  let activeSkillId = 'code-analyzer';
  let width = 0;
  let height = 0;
  let offsetZ = 0;
  let color = [...SKILL_THEMES['code-analyzer'].primary];
  let targetColor = [...SKILL_THEMES['code-analyzer'].primary];

  function refreshTarget() {
    const t = SKILL_THEMES[activeSkillId] || SKILL_THEMES['code-analyzer'];
    targetColor = themeMode === 'light' ? [...t.lightPrimary] : [...t.primary];
  }

  const stars = Array.from({ length: 42 }, () => ({
    x: (Math.random() - 0.5) * 2.6,
    y: (Math.random() - 0.5) * 1.6,
    z: Math.random() * 3 + 0.5,
    r: 0.7 + Math.random() * 1.3
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < 3; i++) {
      color[i] += (targetColor[i] - color[i]) * 0.04;
    }
    const [r, g, b] = color.map((v) => Math.round(v));

    if (enabled) {
      offsetZ = (offsetZ + 0.012) % 0.5;
    }

    // Horizonte de perspectiva inferior sutil
    const horizonY = height * 0.62;
    const cx = width * 0.5;
    const fov = 320;

    ctx.lineWidth = 1;
    for (let gx = -12; gx <= 12; gx++) {
      const xWorld = gx * 0.36;
      const zNear = 0.6;
      const zFar = 5.5;
      const x1 = cx + (xWorld * fov * 2.2) / zNear;
      const y1 = horizonY + (0.85 * fov) / zNear;
      const x2 = cx + (xWorld * fov * 2.2) / zFar;
      const y2 = horizonY + (0.85 * fov) / zFar;

      const grad = ctx.createLinearGradient(x2, y2, x1, y1);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
      grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.065)`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.015)`);
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    for (let gz = 1; gz <= 10; gz++) {
      const z = gz * 0.5 - offsetZ;
      if (z <= 0.45) continue;
      const y = horizonY + (0.85 * fov) / z;
      if (y > height) continue;
      const alpha = Math.max(0, Math.min(0.08, (1 - z / 5.5) * 0.09));
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Partículas de profundidad
    for (const s of stars) {
      if (enabled) {
        s.z -= 0.004;
        if (s.z < 0.4) s.z = 3.4;
      }
      const scale = 1.8 / s.z;
      const sx = cx + s.x * width * 0.35 * scale;
      const sy = height * 0.42 + s.y * height * 0.35 * scale;
      if (sx < 0 || sx > width || sy < 0 || sy > height) continue;
      const a = Math.min(0.45, (1 - s.z / 3.5) * 0.45);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r * Math.min(1.6, scale * 0.65), 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  return {
    setSkill(skillId) {
      activeSkillId = SKILL_THEMES[skillId] ? skillId : 'code-analyzer';
      refreshTarget();
    },
    setTheme(mode) {
      themeMode = mode === 'light' ? 'light' : 'dark';
      refreshTarget();
    },
    setEnabled(next) {
      enabled = Boolean(next);
      return enabled;
    }
  };
}

/**
 * Visor Holográfico 3D Interactivo (arrastrable en 360° con sombreado de caras e iluminación)
 */
export function initScene3D(canvas, onTelemetry) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let enabled = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let activeSkill = 'code-analyzer';
  let themeMode = 'dark';

  function syncPalette() {
    const theme = SKILL_THEMES[activeSkill] || SKILL_THEMES['code-analyzer'];
    if (themeMode === 'light') {
      tgtPrimary = [...theme.lightPrimary];
      tgtSecondary = [...theme.lightSecondary];
      tgtCore = [...theme.lightCore];
    } else {
      tgtPrimary = [...theme.primary];
      tgtSecondary = [...theme.secondary];
      tgtCore = [...theme.core];
    }
  }

  let width = 360;
  let height = 300;

  let rotX = -0.38;
  let rotY = 0.62;
  let velX = 0;
  let velY = 0.006;
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let zoom = 1.0;

  let phase = 0;
  let scanEnergy = 0;

  let curPrimary = [...SKILL_THEMES['code-analyzer'].primary];
  let tgtPrimary = [...SKILL_THEMES['code-analyzer'].primary];
  let curSecondary = [...SKILL_THEMES['code-analyzer'].secondary];
  let tgtSecondary = [...SKILL_THEMES['code-analyzer'].secondary];
  let curCore = [...SKILL_THEMES['code-analyzer'].core];
  let tgtCore = [...SKILL_THEMES['code-analyzer'].core];

  // Pre-construcción de geometrías 3D
  const outerCube = buildCubeMesh(0.92);
  const innerCube = buildCubeMesh(0.46);
  const platters = [
    buildHexPlatter(0.95, -0.58, 0.22),
    buildHexPlatter(0.95, 0.0, 0.22),
    buildHexPlatter(0.95, 0.58, 0.22)
  ];
  const icosa = buildIcosahedronMesh(1.02);
  const innerOcta = buildIcosahedronMesh(0.46);
  const ring1 = buildRing(64, 1.42, 0.52, 0.22);
  const ring2 = buildRing(64, 1.58, -0.68, -0.35);

  const lightDir = (() => {
    const l = { x: -0.45, y: -0.65, z: -0.62 };
    const len = Math.hypot(l.x, l.y, l.z);
    return { x: l.x / len, y: l.y / len, z: l.z / len };
  })();

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(p) {
    const fov = 3.8;
    const zCam = p.z + fov;
    if (zCam <= 0.3) return null;
    const scale = (Math.min(width, height) * 0.34 * zoom * fov) / (zCam * 3.1);
    return {
      x: width * 0.5 + p.x * scale,
      y: height * 0.5 + p.y * scale,
      z: p.z,
      scale
    };
  }

  function drawShadedMesh(mesh, localRx, localRy, localRz, rgbFill, rgbEdge, baseFaceAlpha) {
    const transformed = mesh.vertices.map((v) => {
      const local = rotate3D(v, localRx, localRy, localRz);
      return rotate3D(local, rotX, rotY, 0);
    });
    const projected = transformed.map(project);

    // Ordenar caras de atrás hacia adelante (Painter's Algorithm)
    const sortedFaces = mesh.faces
      .map((indices) => {
        const pts3d = indices.map((idx) => transformed[idx]);
        const pts2d = indices.map((idx) => projected[idx]);
        if (pts2d.some((pt) => !pt)) return null;
        const avgZ = pts3d.reduce((acc, pt) => acc + pt.z, 0) / pts3d.length;
        const normal = computeNormal(pts3d[0], pts3d[1], pts3d[2]);
        return { indices, pts2d, avgZ, normal };
      })
      .filter(Boolean)
      .sort((a, b) => b.avgZ - a.avgZ);

    const [fr, fg, fb] = rgbFill;
    const [er, eg, eb] = rgbEdge;

    for (const face of sortedFaces) {
      const dot = Math.abs(
        face.normal.x * lightDir.x + face.normal.y * lightDir.y + face.normal.z * lightDir.z
      );
      const alpha = Math.min(0.52, baseFaceAlpha + dot * 0.22 + scanEnergy * 0.12);

      ctx.beginPath();
      face.pts2d.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Aristas luminosas con atenuación por profundidad
    for (const [i, j] of mesh.edges) {
      const a = projected[i];
      const b = projected[j];
      if (!a || !b) continue;
      const avgZ = (a.z + b.z) * 0.5;
      const edgeAlpha = Math.max(0.2, Math.min(0.95, 0.68 - avgZ * 0.25 + scanEnergy * 0.25));
      ctx.strokeStyle = `rgba(${er}, ${eg}, ${eb}, ${edgeAlpha.toFixed(3)})`;
      ctx.lineWidth = avgZ < 0 ? 1.65 : 0.95;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    return { transformed, projected };
  }

  function drawRing3D(pts, ryOffset, rgb, alpha) {
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= pts.length; i++) {
      const raw = pts[i % pts.length];
      const spun = rotate3D(raw, 0, ryOffset, 0);
      const world = rotate3D(spun, rotX, rotY, 0);
      const p = project(world);
      if (!p) continue;
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < 3; i++) {
      curPrimary[i] += (tgtPrimary[i] - curPrimary[i]) * 0.07;
      curSecondary[i] += (tgtSecondary[i] - curSecondary[i]) * 0.07;
      curCore[i] += (tgtCore[i] - curCore[i]) * 0.07;
    }

    const pRgb = curPrimary.map((v) => Math.round(v));
    const sRgb = curSecondary.map((v) => Math.round(v));
    const cRgb = curCore.map((v) => Math.round(v));

    if (!isDragging) {
      if (enabled) {
        rotY += velY + scanEnergy * 0.032;
        rotX += velX;
        velX *= 0.92;
        velY += (0.0055 - velY) * 0.04;
      }
    }
    if (enabled) {
      phase += 0.018 + scanEnergy * 0.05;
    }
    scanEnergy *= 0.95;

    // Resplandor volumétrico central
    const glowGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      8,
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * (0.44 + scanEnergy * 0.1)
    );
    glowGrad.addColorStop(0, `rgba(${sRgb[0]}, ${sRgb[1]}, ${sRgb[2]}, ${(0.24 + scanEnergy * 0.2).toFixed(3)})`);
    glowGrad.addColorStop(0.45, `rgba(${pRgb[0]}, ${pRgb[1]}, ${pRgb[2]}, 0.09)`);
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, width, height);

    // Anillos orbitales giroscópicos
    drawRing3D(ring1, phase * 0.8, sRgb, 0.34 + scanEnergy * 0.25);
    drawRing3D(ring2, -phase * 0.65, pRgb, 0.24 + scanEnergy * 0.2);

    let vertexCount = 0;

    if (activeSkill === 'code-analyzer') {
      // Hipercubo 4D (Tesseract): cubo exterior + cubo interior contrarrotante unidos por 8 haces
      const inner = drawShadedMesh(innerCube, -phase * 0.9, -phase * 1.1, 0, sRgb, cRgb, 0.22);
      const outer = drawShadedMesh(outerCube, 0, 0, 0, pRgb, sRgb, 0.09);
      vertexCount = outerCube.vertices.length + innerCube.vertices.length;

      ctx.lineWidth = 1.05;
      for (let i = 0; i < 8; i++) {
        const a = outer.projected[i];
        const b = inner.projected[i];
        if (!a || !b) continue;
        ctx.strokeStyle = `rgba(${cRgb[0]}, ${cRgb[1]}, ${cRgb[2]}, 0.45)`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    } else if (activeSkill === 'sql-architect') {
      // Núcleo Relacional de 3 niveles hexagonales + buses verticales de claves foráneas
      const renderedLayers = platters.map((platter, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        return drawShadedMesh(platter, 0, phase * 0.45 * dir, 0, pRgb, sRgb, 0.14);
      });
      vertexCount = platters.length * 12;

      for (let k = 0; k < 6; k += 2) {
        const topPt = renderedLayers[0].projected[k + 6];
        const midPt = renderedLayers[1].projected[k];
        const botPt = renderedLayers[2].projected[k];
        if (topPt && midPt && botPt) {
          ctx.strokeStyle = `rgba(${cRgb[0]}, ${cRgb[1]}, ${cRgb[2]}, 0.55)`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(topPt.x, topPt.y);
          ctx.lineTo(midPt.x, midPt.y);
          ctx.lineTo(botPt.x, botPt.y);
          ctx.stroke();
        }
      }
    } else {
      // Domo Geodésico de Verificación + núcleo interno + haz de escaneo vertical
      drawShadedMesh(innerOcta, -phase, phase * 1.2, 0, sRgb, cRgb, 0.26);
      const shell = drawShadedMesh(icosa, 0, phase * 0.25, 0, pRgb, sRgb, 0.11);
      vertexCount = icosa.vertices.length + innerOcta.vertices.length;

      // Haz horizontal de verificación QA
      const scanY = height * 0.5 + Math.sin(phase * 1.8) * (height * 0.25);
      const scanGrad = ctx.createLinearGradient(width * 0.2, scanY, width * 0.8, scanY);
      scanGrad.addColorStop(0, `rgba(${sRgb[0]}, ${sRgb[1]}, ${sRgb[2]}, 0)`);
      scanGrad.addColorStop(0.5, `rgba(${cRgb[0]}, ${cRgb[1]}, ${cRgb[2]}, 0.55)`);
      scanGrad.addColorStop(1, `rgba(${sRgb[0]}, ${sRgb[1]}, ${sRgb[2]}, 0)`);
      ctx.strokeStyle = scanGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(width * 0.2, scanY);
      ctx.lineTo(width * 0.8, scanY);
      ctx.stroke();

      for (const v of shell.projected) {
        if (!v) continue;
        ctx.fillStyle = `rgba(${cRgb[0]}, ${cRgb[1]}, ${cRgb[2]}, 0.75)`;
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.z < 0 ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (typeof onTelemetry === 'function') {
      const degX = (((rotX * 180) / Math.PI) % 360).toFixed(0);
      const degY = (((rotY * 180) / Math.PI) % 360).toFixed(0);
      onTelemetry({
        label: SKILL_THEMES[activeSkill]?.label || 'NUCLEO 3D',
        coords: `RX ${degX}° · RY ${degY}° · VTX ${vertexCount}`
      });
    }

    requestAnimationFrame(render);
  }

  // Interacción táctil y de mouse (rotación orbital 360°)
  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    rotY += dx * 0.009;
    rotX = Math.max(-1.35, Math.min(1.35, rotX + dy * 0.009));
    velY = dx * 0.0018;
    velX = dy * 0.0012;
  });

  const endDrag = () => {
    isDragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom = Math.max(0.75, Math.min(1.35, zoom - e.deltaY * 0.0008));
    },
    { passive: false }
  );

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(render);

  return {
    setSkill(skillId) {
      activeSkill = SKILL_THEMES[skillId] ? skillId : 'code-analyzer';
      syncPalette();
      scanEnergy = 0.85;
    },
    setTheme(mode) {
      themeMode = mode === 'light' ? 'light' : 'dark';
      syncPalette();
      scanEnergy = 0.45;
    },
    triggerPulse() {
      scanEnergy = 1.0;
    },
    resetOrbit() {
      rotX = -0.38;
      rotY = 0.62;
      zoom = 1.0;
      scanEnergy = 0.6;
    },
    setEnabled(next) {
      enabled = Boolean(next);
      return enabled;
    },
    isEnabled() {
      return enabled;
    }
  };
}

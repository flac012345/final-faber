import { initBackdrop3D, initScene3D } from '/scene3d.js';

const skillsGrid = document.getElementById('skillsGrid');
const presetsBar = document.getElementById('presetsBar');
const editorFilename = document.getElementById('editorFilename');
const codeInput = document.getElementById('codeInput');
const lineNumbers = document.getElementById('lineNumbers');
const clearBtn = document.getElementById('clearBtn');
const runBtn = document.getElementById('runBtn');
const copyBtn = document.getElementById('copyBtn');
const exportBtn = document.getElementById('exportBtn');
const charCount = document.getElementById('charCount');
const lineCount = document.getElementById('lineCount');
const outputContent = document.getElementById('outputContent');
const warningBanner = document.getElementById('warningBanner');
const resultMetaSubtitle = document.getElementById('resultMetaSubtitle');
const engineStatus = document.getElementById('engineStatus');
const hudGeometry = document.getElementById('hudGeometry');
const hudCoords = document.getElementById('hudCoords');
const resetOrbitBtn = document.getElementById('resetOrbitBtn');
const toggle3dBtn = document.getElementById('toggle3dBtn');
const toggle3dLabel = document.getElementById('toggle3dLabel');

// Tema Oscuro / Claro
const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeToggleLabel = document.getElementById('themeToggleLabel');
const themeIconSun = document.getElementById('themeIconSun');
const themeIconMoon = document.getElementById('themeIconMoon');

// Asistente IA
const jumpAssistantBtn = document.getElementById('jumpAssistantBtn');
const assistantSection = document.getElementById('assistantSection');
const chatMessages = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChatBtn');
const resetChatBtn = document.getElementById('resetChatBtn');
const attachContextToggle = document.getElementById('attachContextToggle');
const chatStatusMeta = document.getElementById('chatStatusMeta');

// Modal de Gemini API
const apiModal = document.getElementById('apiModal');
const openApiModalBtn = document.getElementById('openApiModalBtn');
const closeApiModalBtn = document.getElementById('closeApiModalBtn');
const saveApiConfigBtn = document.getElementById('saveApiConfigBtn');
const apiKeyInput = document.getElementById('apiKeyInput');
const toggleKeyBtn = document.getElementById('toggleKeyBtn');
const modelInput = document.getElementById('modelInput');

// Elementos de experiencia de usuario
const toastStack = document.getElementById('toastStack');
const liveToggle = document.getElementById('liveToggle');
const draftStatus = document.getElementById('draftStatus');
const restoreSampleBtn = document.getElementById('restoreSampleBtn');
const onboardingStrip = document.getElementById('onboardingStrip');
const dismissOnboardingBtn = document.getElementById('dismissOnboardingBtn');
const shortcutsModal = document.getElementById('shortcutsModal');
const openShortcutsBtn = document.getElementById('openShortcutsBtn');
const backToTopBtn = document.getElementById('backToTopBtn');
const chatCounter = document.getElementById('chatCounter');

const DRAFT_PREFIX = 'infomentor-draft-';
let liveTimer = null;
let draftTimer = null;
let analysisSeq = 0;

/** Notificación breve no intrusiva */
function showToast(message, type = 'info', duration = 2600) {
  if (!toastStack) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.textContent = message;
  toastStack.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
}

function showSkeleton() {
  outputContent.innerHTML = `
    <div class="skeleton-block" style="height:84px"></div>
    <div class="skeleton-row">
      <div class="skeleton-block" style="height:62px"></div>
      <div class="skeleton-block" style="height:62px"></div>
      <div class="skeleton-block" style="height:62px"></div>
    </div>
    <div class="skeleton-block" style="height:180px"></div>
    <div class="skeleton-block" style="height:110px"></div>
  `;
}

function showEmptyGuide() {
  outputContent.innerHTML = `
    <div class="empty-guide">
      <svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" />
        <polygon points="24,13 34,18.5 34,29.5 24,35 14,29.5 14,18.5" opacity="0.5" />
      </svg>
      <h3>El editor está vacío</h3>
      <p>Escribe o pega tu código, o carga uno de los escenarios de ejemplo para ver el diagnóstico al instante.</p>
      <button type="button" class="btn-subtle" data-action="restore-sample">Cargar escenario de ejemplo</button>
    </div>
  `;
  resultMetaSubtitle.textContent = 'Esperando entrada';
  copyBtn.disabled = true;
  exportBtn.disabled = true;
}

function saveDraft() {
  if (!selectedSkillId) return;
  localStorage.setItem(DRAFT_PREFIX + selectedSkillId, codeInput.value);
  if (draftStatus) {
    draftStatus.textContent = 'Borrador guardado';
    draftStatus.classList.add('saved');
  }
}

function loadDraft(skillId) {
  return localStorage.getItem(DRAFT_PREFIX + skillId);
}

const SEVERITY_WEIGHTS = { Crítica: 30, Alta: 18, Media: 9, Sugerencia: 4, Baja: 3, Info: 0 };

function buildHealthCard(data) {
  const findings = data.findings || [];
  if (findings.length === 0) return '';

  const penalty = findings.reduce((acc, f) => acc + (SEVERITY_WEIGHTS[f.severity] ?? 5), 0);
  const score = Math.max(0, Math.min(100, 100 - penalty));

  let label = 'Excelente';
  let desc = 'No se detectaron riesgos relevantes. El fragmento sigue buenas prácticas.';
  let color = '#10b981';
  if (score < 40) {
    label = 'Riesgo alto';
    desc = 'Hay problemas críticos que conviene corregir antes de continuar.';
    color = '#ef4444';
  } else if (score < 65) {
    label = 'Requiere mejoras';
    desc = 'Se encontraron hallazgos importantes de rendimiento o integridad.';
    color = '#f97316';
  } else if (score < 85) {
    label = 'Aceptable';
    desc = 'El código es funcional, con algunas oportunidades de optimización.';
    color = '#eab308';
  }

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);

  return `
    <div class="health-card">
      <div class="health-ring" role="img" aria-label="Índice de calidad ${score} de 100">
        <svg viewBox="0 0 72 72" width="72" height="72">
          <circle cx="36" cy="36" r="${radius}" fill="none" stroke="var(--border-dim)" stroke-width="6" />
          <circle class="progress" cx="36" cy="36" r="${radius}" fill="none" stroke="${color}" stroke-width="6"
            stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />
        </svg>
        <span class="health-ring-value">${score}</span>
      </div>
      <div class="health-info">
        <span class="health-label">Índice de calidad: ${label}</span>
        <p class="health-desc">${desc}</p>
      </div>
      <div class="health-actions">
        <button type="button" class="btn-subtle" data-action="ask-fix">Cómo corregirlo con IA</button>
      </div>
    </div>
  `;
}

// Inicializar motores 3D (fondo espacial + núcleo holográfico interactivo)
const backdrop3d = initBackdrop3D(document.getElementById('backdrop3d'));
const core3d = initScene3D(document.getElementById('core3d'), (telemetry) => {
  if (hudGeometry) hudGeometry.textContent = telemetry.label;
  if (hudCoords) hudCoords.textContent = telemetry.coords;
});

const SKILL_ICONS = {
  'code-analyzer': `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="4" x2="10" y2="20"/></svg>`,
  'sql-architect': `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>`,
  'test-engineer': `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v6c0 4.5-3 8.2-7 9.5C8 20.2 5 16.5 5 12V6l7-3z"/><polyline points="9 12 11 14 15 10"/></svg>`
};

const SKILL_FILES = {
  'code-analyzer': 'algoritmo_complejidad.js',
  'sql-architect': 'arquitectura_relacional.sql',
  'test-engineer': 'modulo_verificacion.js'
};

const SKILL_PRESETS = {
  'code-analyzer': [
    {
      title: 'Duplicados O(n²)',
      code: `function encontrarDuplicados(arr) {
  var duplicados = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] == arr[j] && !duplicados.includes(arr[i])) {
        duplicados.push(arr[i]);
      }
    }
  }
  return duplicados;
}`
    },
    {
      title: 'Búsqueda Binaria O(log n)',
      code: `function busquedaBinaria(lista, objetivo) {
  let izq = 0;
  let der = lista.length - 1;
  while (izq <= der) {
    const medio = Math.floor((izq + der) / 2);
    if (lista[medio] === objetivo) return medio;
    if (lista[medio] < objetivo) izq = medio + 1;
    else der = medio - 1;
  }
  return -1;
}`
    },
    {
      title: 'Fibonacci Recursivo',
      code: `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}`
    }
  ],
  'sql-architect': [
    {
      title: 'Esquema Académico DDL',
      code: `CREATE TABLE estudiantes (
  id INT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(120)
);

CREATE TABLE matriculas (
  id INT PRIMARY KEY,
  estudiante_id INT,
  curso VARCHAR(80),
  nota DECIMAL(4,2),
  FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id)
);

SELECT * FROM estudiantes e JOIN matriculas m ON e.id = m.estudiante_id;`
    },
    {
      title: 'Auditoría Riesgo Crítico',
      code: `CREATE TABLE cuentas_bancarias (
  numero_cuenta VARCHAR(20),
  titular VARCHAR(100),
  ciudad VARCHAR(60),
  saldo DECIMAL(12,2)
);

UPDATE cuentas_bancarias SET saldo = 0;
DELETE FROM cuentas_bancarias;`
    },
    {
      title: 'Diseño desde Lenguaje Natural',
      code: `Sistema hospitalario para gestionar pacientes, medicos, citas clinicas y recetas`
    }
  ],
  'test-engineer': [
    {
      title: 'Promedio Ponderado (JS)',
      code: `export function calcularPromedioPonderado(notas, pesos) {
  if (!Array.isArray(notas) || !Array.isArray(pesos)) {
    throw new TypeError('Las notas y pesos deben ser arreglos');
  }
  if (notas.length === 0 || notas.length !== pesos.length) {
    throw new Error('Los arreglos deben tener igual longitud y no estar vacíos');
  }
  let suma = 0;
  let totalPesos = 0;
  for (let i = 0; i < notas.length; i++) {
    suma += notas[i] * pesos[i];
    totalPesos += pesos[i];
  }
  if (totalPesos === 0) throw new Error('La suma de pesos no puede ser cero');
  return Number((suma / totalPesos).toFixed(2));
}`
    },
    {
      title: 'Descuento Impuestos (Python)',
      code: `def calcular_total_factura(monto_base, porcentaje_descuento):
    if monto_base is None or monto_base < 0:
        raise ValueError("El monto base no puede ser negativo")
    descuento = monto_base * (porcentaje_descuento / 100)
    return round(monto_base - descuento, 2)`
    }
  ]
};

const METRIC_LABELS = {
  language: 'Lenguaje',
  linesCount: 'Líneas (LOC)',
  maxLoopDepth: 'Anidamiento',
  totalLoops: 'Total Bucles',
  timeComplexity: 'Big-O Temporal',
  spaceComplexity: 'Big-O Espacial',
  cyclomaticComplexity: 'McCabe (M)',
  mode: 'Modo SQL',
  tablesDetected: 'Tablas DDL',
  issuesCount: 'Hallazgos',
  functionsDetected: 'Funciones',
  edgeCasesCount: 'Casos Borde'
};

let skills = [];
let selectedSkillId = null;
let lastResult = null;
let viewMode = 'visual';
let chatHistory = [];
let currentTheme = localStorage.getItem('infomentor-theme') === 'light' ? 'light' : 'dark';

function applyTheme(mode) {
  currentTheme = mode === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = currentTheme;
  localStorage.setItem('infomentor-theme', currentTheme);

  const isLight = currentTheme === 'light';
  if (themeToggleLabel) themeToggleLabel.textContent = isLight ? 'Modo Oscuro' : 'Modo Claro';
  if (themeIconSun) themeIconSun.classList.toggle('hidden', !isLight);
  if (themeIconMoon) themeIconMoon.classList.toggle('hidden', isLight);

  backdrop3d?.setTheme(currentTheme);
  core3d?.setTheme(currentTheme);
  if (lastResult && viewMode === 'visual') {
    renderActiveView();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInlineCode(str) {
  return escapeHtml(str).replace(/`([^`]+)`/g, '<code>$1</code>');
}

function renderMarkdown(md) {
  const codeBlocks = [];
  let text = md.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    const safeLang = escapeHtml(lang || 'codigo');
    codeBlocks.push(
      `<div class="code-snippet-box">
        <div class="code-snippet-head"><span>${safeLang}</span></div>
        <pre><code>${escapeHtml(code.trimEnd())}</code></pre>
      </div>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  text = escapeHtml(text);
  text = text.replace(/^#### (.*)$/gm, '<h4>$1</h4>');
  text = text.replace(/^### (.*)$/gm, '<h3>$1</h3>');
  text = text.replace(/^## (.*)$/gm, '<h2>$1</h2>');
  text = text.replace(/^---$/gm, '<hr />');
  text = text.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/^- (.*)$/gm, '<li>$1</li>');
  text = text.replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
  text = text.replace(/\n{2,}/g, '</p><p>');
  text = `<p>${text}</p>`;
  text = text.replace(/<p>(<h[234]>|<ul>|<hr \/>|<blockquote>|@@CODEBLOCK_)/g, '$1');
  text = text.replace(/(<\/h[234]>|<\/ul>|<hr \/>|<\/blockquote>)<\/p>/g, '$1');

  codeBlocks.forEach((html, idx) => {
    text = text.replace(`@@CODEBLOCK_${idx}@@`, html);
  });
  return `<div class="editorial-report">${text}</div>`;
}

/**
 * Formatea las respuestas limpias del Asistente IA (sin asteriscos ni Markdown crudo)
 * en párrafos editoriales, encabezados y pasos numerados.
 */
function formatCleanAssistantReply(text) {
  const clean = String(text || '').replace(/\*/g, '').trim();
  const lines = clean.split(/\r?\n/);
  const htmlParts = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s,()/-]{2,64}:$/.test(line)) {
      htmlParts.push(`<span class="chat-section-label">${escapeHtml(line)}</span>`);
    } else if (/^\d+\.\s+/.test(line) || /^–\s+/.test(line)) {
      htmlParts.push(`<div class="chat-step-line">${escapeHtml(line)}</div>`);
    } else {
      htmlParts.push(`<p>${escapeHtml(line)}</p>`);
    }
  }

  return htmlParts.join('');
}

function buildComplexityChartSVG(detectedTime) {
  const curves = [
    { key: 'O(1)', label: 'O(1)', path: 'M 28 132 L 360 132' },
    { key: 'O(log n)', label: 'O(log n)', path: 'M 28 132 Q 110 112 360 104' },
    { key: 'O(n)', label: 'O(n)', path: 'M 28 132 L 360 66' },
    { key: 'O(n log n)', label: 'O(n log n)', path: 'M 28 132 Q 180 96 360 36' },
    { key: 'O(n^2)', label: 'O(n²)', path: 'M 28 132 Q 130 124 245 16' },
    { key: 'O(2^n)', label: 'O(2ⁿ)', path: 'M 28 132 Q 95 128 155 12' }
  ];

  const activeKey =
    curves.find((c) => detectedTime.includes(c.key))?.key ||
    (/O\(n\^\d/.test(detectedTime) ? 'O(n^2)' : 'O(n)');

  const pathsSvg = curves
    .map((c) => {
      const active = c.key === activeKey;
      const stroke = active ? 'var(--chart-active)' : 'var(--chart-curve)';
      const width = active ? '2.8' : '1.2';
      const dash = active ? '' : 'stroke-dasharray="4 4"';
      return `<path d="${c.path}" fill="none" stroke="${stroke}" stroke-width="${width}" ${dash} />`;
    })
    .join('');

  return `
    <div class="complexity-chart-wrap">
      <svg class="complexity-svg" viewBox="0 0 390 150" preserveAspectRatio="none">
        <line x1="28" y1="12" x2="28" y2="132" stroke="var(--chart-axis)" stroke-width="1" />
        <line x1="28" y1="132" x2="372" y2="132" stroke="var(--chart-axis)" stroke-width="1" />
        ${pathsSvg}
        <text x="364" y="129" fill="var(--chart-text)" font-size="9" font-family="monospace">O(1)</text>
        <text x="364" y="102" fill="var(--chart-text)" font-size="9" font-family="monospace">O(log n)</text>
        <text x="364" y="65" fill="var(--chart-text)" font-size="9" font-family="monospace">O(n)</text>
        <text x="330" y="32" fill="var(--chart-text)" font-size="9" font-family="monospace">O(n log n)</text>
        <text x="248" y="18" fill="var(--chart-text)" font-size="9" font-family="monospace">O(n²)</text>
        <text x="158" y="16" fill="var(--chart-text)" font-size="9" font-family="monospace">O(2ⁿ)</text>
        <text x="190" y="146" fill="var(--chart-text)" font-size="9" font-family="monospace">Tamaño de entrada (n) →</text>
      </svg>
    </div>
  `;
}

function buildVisualDashboard(data) {
  const metricEntries = Object.entries(data.metrics || {});
  const kpiHtml = `
    <div class="kpi-bento">
      ${metricEntries
        .map(
          ([k, v]) => `
        <div class="kpi-card">
          <span class="kpi-label">${escapeHtml(METRIC_LABELS[k] || k)}</span>
          <span class="kpi-value">${escapeHtml(v)}</span>
        </div>`
        )
        .join('')}
    </div>
  `;

  let domainHtml = '';

  if (data.skillId === 'code-analyzer') {
    const cyc = Number(data.metrics?.cyclomaticComplexity || 1);
    const cycPct = Math.min(100, Math.round((cyc / 20) * 100));
    domainHtml = `
      <div class="visual-card">
        <div class="visual-card-header">
          <span class="visual-card-title">Curva de Crecimiento Asintótico</span>
          <span class="visual-badge">${escapeHtml(data.metrics.timeComplexity)}</span>
        </div>
        ${buildComplexityChartSVG(String(data.metrics.timeComplexity || 'O(1)'))}
        <div class="gauge-row">
          <div class="gauge-labels">
            <span>Complejidad Ciclomática de McCabe: <strong>${cyc}</strong></span>
            <span>${escapeHtml(data.cyclomaticRisk || '')}</span>
          </div>
          <div class="gauge-track">
            <div class="gauge-fill" style="width:${cycPct}%"></div>
          </div>
        </div>
      </div>
    `;
  } else if (data.skillId === 'sql-architect') {
    const tables = data.tables || [];
    if (tables.length > 0) {
      const fkLookup = new Set();
      tables.forEach((t) => {
        (t.foreignKeys || []).forEach((fk) => fkLookup.add(`${t.tableName}.${fk.column}`));
      });

      domainHtml = `
        <div class="visual-card">
          <div class="visual-card-header">
            <span class="visual-card-title">Topología Relacional Detectada</span>
            <span class="visual-badge">${tables.length} ${tables.length === 1 ? 'Entidad' : 'Entidades'}</span>
          </div>
          <div class="er-grid">
            ${tables
              .map(
                (t) => `
              <div class="er-table-node">
                <div class="er-table-head">
                  <span>${escapeHtml(t.tableName)}</span>
                  <span class="col-type">${t.columns.length} cols</span>
                </div>
                <ul class="er-cols">
                  ${t.columns
                    .map((c) => {
                      const isFk = fkLookup.has(`${t.tableName}.${c.name}`);
                      return `<li>
                        <span>${escapeHtml(c.name)}</span>
                        <span class="col-badges">
                          ${c.isPK ? '<span class="tag-pk">PK</span>' : ''}
                          ${isFk ? '<span class="tag-fk">FK</span>' : ''}
                          <span class="col-type">${escapeHtml(c.type)}</span>
                        </span>
                      </li>`;
                    })
                    .join('')}
                </ul>
              </div>`
              )
              .join('')}
          </div>
        </div>
      `;
    }
    if (data.mermaid) {
      domainHtml += `
        <div class="code-snippet-box">
          <div class="code-snippet-head"><span>Mermaid erDiagram</span></div>
          <pre><code>${escapeHtml(data.mermaid)}</code></pre>
        </div>
      `;
    }
  } else if (data.skillId === 'test-engineer') {
    const edgeGroups = data.edgeCases || [];
    if (edgeGroups.length > 0) {
      const rows = edgeGroups.flatMap((fn) =>
        fn.cases.map(
          (c) => `
          <div class="matrix-row">
            <span class="case-pill">${escapeHtml(c.type)}</span>
            <div><strong>${escapeHtml(fn.functionName)}():</strong> ${formatInlineCode(c.description)}</div>
          </div>`
        )
      );
      domainHtml = `
        <div class="visual-card">
          <div class="visual-card-header">
            <span class="visual-card-title">Matriz de Partición y Valores Límite</span>
            <span class="visual-badge">${rows.length} Escenarios</span>
          </div>
          <div class="matrix-list">${rows.join('')}</div>
        </div>
      `;
    }
    if (data.suite) {
      domainHtml += `
        <div class="code-snippet-box">
          <div class="code-snippet-head"><span>Suite Ejecutable (${escapeHtml(data.metrics.language)})</span></div>
          <pre><code>${escapeHtml(data.suite)}</code></pre>
        </div>
      `;
    }
  }

  const findings = data.findings || [];
  const findingsHtml =
    findings.length > 0
      ? `
    <div class="visual-card">
      <div class="visual-card-header">
        <span class="visual-card-title">Auditoría Técnica y Recomendaciones</span>
        <div class="sev-filters" role="group" aria-label="Filtrar por severidad">
          <button type="button" class="sev-filter active" data-sev="all">Todos (${findings.length})</button>
          ${[...new Set(findings.map((f) => f.severity))]
            .map(
              (sev) =>
                `<button type="button" class="sev-filter" data-sev="${escapeHtml(sev)}">${escapeHtml(sev)} (${findings.filter((f) => f.severity === sev).length})</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="findings-stack">
        ${findings
          .map(
            (f) => `
          <div class="finding-card" data-sev="${escapeHtml(f.severity)}">
            <div class="finding-head">
              <span class="sev-tag">${escapeHtml(f.severity)}</span>
              <span class="finding-title">${formatInlineCode(f.issue)}</span>
            </div>
            <p class="finding-rec">${formatInlineCode(f.recommendation)}</p>
          </div>`
          )
          .join('')}
      </div>
    </div>`
      : '';

  const aiSplit = (data.markdown || '').split('## Análisis Profundo con IA Generativa');
  const aiExtraHtml =
    aiSplit.length > 1
      ? `<div class="visual-card">
          <div class="visual-card-header">
            <span class="visual-card-title">Razonamiento Generativo (Google Gemini)</span>
            <span class="visual-badge">IA Híbrida</span>
          </div>
          ${renderMarkdown(aiSplit[1].trim())}
        </div>`
      : '';

  return `${buildHealthCard(data)}${kpiHtml}${domainHtml}${findingsHtml}${aiExtraHtml}`;
}

function renderActiveView() {
  if (!lastResult) return;
  if (viewMode === 'raw') {
    outputContent.innerHTML = `<pre class="raw-pre">${escapeHtml(lastResult.markdown || '')}</pre>`;
  } else if (viewMode === 'report') {
    outputContent.innerHTML = renderMarkdown(lastResult.markdown || '');
  } else {
    outputContent.innerHTML = buildVisualDashboard(lastResult);
  }
}

function updateEditorMetrics() {
  const val = codeInput.value;
  const lines = val ? val.split(/\r?\n/).length : 1;
  lineCount.textContent = `${lines} ${lines === 1 ? 'LÍNEA' : 'LÍNEAS'}`;
  charCount.textContent = `${val.length} CARACTERES`;
  lineNumbers.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
}

function attach3DTilt(card) {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 8;
    const ry = (px - 0.5) * 8;
    card.style.setProperty('--mx', `${px * 100}%`);
    card.style.setProperty('--my', `${py * 100}%`);
    card.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(5px)`;
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  });
}

function renderPresets(skillId) {
  const list = SKILL_PRESETS[skillId] || [];
  presetsBar.innerHTML = list
    .map(
      (p, idx) =>
        `<button type="button" class="preset-pill ${idx === 0 ? 'active' : ''}" data-idx="${idx}">${escapeHtml(p.title)}</button>`
    )
    .join('');

  presetsBar.querySelectorAll('.preset-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      presetsBar.querySelectorAll('.preset-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const preset = list[Number(btn.dataset.idx)];
      if (preset) {
        codeInput.value = preset.code;
        updateEditorMetrics();
        runAnalysis({ useAI: false });
      }
    });
  });
}

function selectSkill(skillId, autoRun = true) {
  selectedSkillId = skillId;
  document.body.dataset.skill = skillId;
  backdrop3d?.setSkill(skillId);
  core3d?.setSkill(skillId);

  if (editorFilename) {
    editorFilename.textContent = SKILL_FILES[skillId] || 'codigo.txt';
  }

  document.querySelectorAll('.skill-card').forEach((card) => {
    const active = card.dataset.id === skillId;
    card.classList.toggle('active', active);
    card.setAttribute('aria-selected', String(active));
  });

  renderPresets(skillId);
  const firstPreset = SKILL_PRESETS[skillId]?.[0];
  const skillMeta = skills.find((s) => s.id === skillId);
  const draft = loadDraft(skillId);
  codeInput.value =
    draft !== null && draft.trim()
      ? draft
      : firstPreset
        ? firstPreset.code
        : skillMeta?.sampleInput || '';
  if (draftStatus) {
    draftStatus.textContent = draft !== null && draft.trim() ? 'Borrador restaurado' : '';
    draftStatus.classList.remove('saved');
  }
  updateEditorMetrics();

  if (autoRun) {
    runAnalysis({ useAI: false });
  }
}

async function runAnalysis({ useAI = true, silent = false } = {}) {
  if (!selectedSkillId) return;

  if (!codeInput.value.trim()) {
    showEmptyGuide();
    if (!silent) showToast('Escribe o carga código antes de ejecutar el diagnóstico.', 'warning');
    return;
  }

  const seq = ++analysisSeq;
  const textSpan = runBtn.querySelector('.btn-text');
  if (!silent) {
    runBtn.disabled = true;
    if (textSpan) textSpan.textContent = useAI ? 'Analizando con IA...' : 'Analizando...';
    showSkeleton();
    core3d?.triggerPulse();
  }
  warningBanner.classList.add('hidden');

  try {
    const res = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skillId: selectedSkillId,
        input: codeInput.value,
        apiKey: apiKeyInput.value.trim() || undefined,
        model: modelInput.value.trim() || undefined,
        useAI
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Error al ejecutar el módulo');
    }

    // Descartar respuestas obsoletas si el usuario siguió escribiendo
    if (seq !== analysisSeq) return;

    lastResult = data;
    copyBtn.disabled = !data.markdown;
    exportBtn.disabled = !data.markdown;
    resultMetaSubtitle.textContent = `${data.mode} · ${data.elapsedMs} ms`;

    if (data.aiWarning) {
      warningBanner.textContent = data.aiWarning;
      warningBanner.classList.remove('hidden');
    }

    renderActiveView();
    if (!silent && useAI && !data.aiWarning && /Híbrido/.test(data.mode)) {
      showToast('Diagnóstico con IA completado.', 'success');
    }
  } catch (err) {
    if (seq !== analysisSeq) return;
    resultMetaSubtitle.textContent = 'Error de análisis';
    outputContent.innerHTML = `<div class="visual-card"><p class="finding-rec" style="color:#ef4444;">${escapeHtml(err.message)}</p></div>`;
    if (!silent) showToast(err.message, 'error', 4000);
  } finally {
    if (!silent) {
      runBtn.disabled = false;
      if (textSpan) textSpan.textContent = 'Ejecutar diagnóstico';
    }
  }
}

/* =========================================================
   Asistente IA Especializado en Ingeniería Informática
   ========================================================= */
function appendChatMessage({ role, text, meta = '' }) {
  const wrapper = document.createElement('div');
  wrapper.className = `chat-msg ${role === 'user' ? 'user' : 'assistant'}`;

  const roleLabel =
    role === 'user' ? 'CONSULTA DEL ESTUDIANTE' : 'INFOMENTOR IA · INGENIERÍA INFORMÁTICA';

  const copyAction =
    role === 'assistant'
      ? `<button type="button" class="chat-copy-btn">Copiar</button>`
      : '';

  const bodyHtml =
    role === 'user'
      ? `<p>${escapeHtml(text)}</p>`
      : formatCleanAssistantReply(text);

  wrapper.innerHTML = `
    <div class="chat-msg-head">
      <span class="chat-role">${roleLabel}</span>
      <span class="chat-meta-right">
        ${meta ? `<span class="chat-latency">${escapeHtml(meta)}</span>` : ''}
        ${copyAction}
      </span>
    </div>
    <div class="chat-body">${bodyHtml}</div>
  `;

  if (role === 'assistant') {
    const btn = wrapper.querySelector('.chat-copy-btn');
    btn?.addEventListener('click', async () => {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copiado';
      setTimeout(() => {
        btn.textContent = 'Copiar';
      }, 1400);
    });
  }

  chatMessages.appendChild(wrapper);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return wrapper;
}

function initWelcomeMessage() {
  chatMessages.innerHTML = '';
  chatHistory = [];
  appendChatMessage({
    role: 'assistant',
    text: [
      'Bienvenido al Asistente Técnico de Ingeniería Informática:',
      'Puedes realizar consultas sobre algoritmos, complejidad computacional, diseño de bases de datos SQL, arquitectura de software, redes, sistemas operativos y pruebas unitarias.',
      '1. Las respuestas se redactan en español profesional, con estructura clara y sin asteriscos ni marcas de formato.',
      '2. Si dejas marcada la opción Adjuntar código del editor, analizaré directamente el fragmento que tienes abierto arriba.'
    ].join('\n'),
    meta: 'Especialista listo'
  });
}

async function sendAssistantQuestion(customPrompt) {
  const text = (customPrompt !== undefined ? customPrompt : chatInput.value).trim();
  if (!text) return;

  chatInput.value = '';
  appendChatMessage({ role: 'user', text });

  const thinkingNode = document.createElement('div');
  thinkingNode.className = 'chat-msg assistant';
  thinkingNode.innerHTML = `
    <div class="chat-msg-head">
      <span class="chat-role">INFOMENTOR IA · PROCESANDO</span>
    </div>
    <div class="chat-thinking">
      <div class="thinking-bars"><span></span><span></span><span></span></div>
      <span>Redactando respuesta técnica clara...</span>
    </div>
  `;
  chatMessages.appendChild(thinkingNode);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  sendChatBtn.disabled = true;
  core3d?.triggerPulse();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: chatHistory,
        contextCode: attachContextToggle.checked ? codeInput.value : '',
        skillId: selectedSkillId,
        apiKey: apiKeyInput.value.trim() || undefined,
        model: modelInput.value.trim() || undefined
      })
    });

    const data = await res.json();
    thinkingNode.remove();

    if (!res.ok) {
      throw new Error(data.error || 'No se pudo procesar la consulta');
    }

    const replyText = data.reply || 'No se recibió contenido de respuesta.';
    appendChatMessage({
      role: 'assistant',
      text: replyText,
      meta: `${data.mode} · ${data.elapsedMs} ms`
    });

    chatHistory.push({ role: 'user', text });
    chatHistory.push({ role: 'model', text: replyText });
    chatStatusMeta.textContent = `${data.mode} · Última respuesta en ${data.elapsedMs} ms`;
  } catch (err) {
    thinkingNode.remove();
    appendChatMessage({
      role: 'assistant',
      text: `Aviso de ejecución:\n${err.message}`,
      meta: 'Error'
    });
  } finally {
    sendChatBtn.disabled = false;
    chatInput.focus();
  }
}

async function init() {
  applyTheme(currentTheme);
  initWelcomeMessage();

  try {
    const [healthRes, skillsRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/skills')
    ]);
    const health = await healthRes.json();
    const data = await skillsRes.json();

    engineStatus.textContent = health.hasEnvApiKey
      ? 'Modo Híbrido (Gemini + Local)'
      : 'Motor Local Activo';

    skills = data.skills || [];
    skillsGrid.innerHTML = skills
      .map((s, index) => {
        const icon = SKILL_ICONS[s.id] || '';
        return `
          <button type="button" class="skill-card" role="tab" data-id="${escapeHtml(s.id)}">
            <div class="skill-top">
              <div class="skill-icon-box" aria-hidden="true">${icon}</div>
              <span class="skill-index">MODULO 0${index + 1}</span>
            </div>
            <span class="skill-title">${escapeHtml(s.shortName || s.name)}</span>
            <span class="skill-desc">${escapeHtml(s.description)}</span>
          </button>
        `;
      })
      .join('');

    document.querySelectorAll('.skill-card').forEach((card) => {
      attach3DTilt(card);
      card.addEventListener('click', () => selectSkill(card.dataset.id, true));
    });

    if (skills.length > 0) {
      selectSkill(skills[0].id, true);
    }
  } catch (err) {
    engineStatus.textContent = 'Servidor desconectado';
    outputContent.innerHTML = `<div class="visual-card"><p class="finding-rec">${escapeHtml(err.message)}</p></div>`;
  }
}

// Eventos de navegación y tema
function toggleTheme() {
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  showToast(currentTheme === 'light' ? 'Modo claro activado.' : 'Modo oscuro activado.', 'info', 1600);
}

themeToggleBtn?.addEventListener('click', toggleTheme);

jumpAssistantBtn?.addEventListener('click', () => {
  assistantSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => chatInput?.focus(), 350);
});

// Eventos del editor
codeInput.addEventListener('input', () => {
  updateEditorMetrics();

  if (draftStatus) {
    draftStatus.textContent = 'Guardando...';
    draftStatus.classList.remove('saved');
  }
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 600);

  if (liveToggle?.checked) {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => runAnalysis({ useAI: false, silent: true }), 550);
  }
});
codeInput.addEventListener('scroll', () => {
  lineNumbers.scrollTop = codeInput.scrollTop;
});
codeInput.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    runAnalysis({ useAI: true });
    return;
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;
    codeInput.value = `${codeInput.value.slice(0, start)}  ${codeInput.value.slice(end)}`;
    codeInput.selectionStart = codeInput.selectionEnd = start + 2;
    updateEditorMetrics();
  }
});

clearBtn.addEventListener('click', () => {
  const previous = codeInput.value;
  codeInput.value = '';
  updateEditorMetrics();
  saveDraft();
  showEmptyGuide();
  codeInput.focus();

  if (previous.trim()) {
    showToast('Editor vaciado. Usa Restaurar para recuperar el ejemplo.', 'info');
  }
});

function restoreSample() {
  const preset = SKILL_PRESETS[selectedSkillId]?.[0];
  if (!preset) return;
  codeInput.value = preset.code;
  localStorage.removeItem(DRAFT_PREFIX + selectedSkillId);
  if (draftStatus) {
    draftStatus.textContent = '';
    draftStatus.classList.remove('saved');
  }
  presetsBar.querySelectorAll('.preset-pill').forEach((b, idx) => b.classList.toggle('active', idx === 0));
  updateEditorMetrics();
  runAnalysis({ useAI: false });
  showToast('Escenario de ejemplo restaurado.', 'success');
}

restoreSampleBtn?.addEventListener('click', restoreSample);

// Acciones delegadas dentro del panel de resultados
outputContent.addEventListener('click', (e) => {
  const filterBtn = e.target.closest('.sev-filter');
  if (filterBtn) {
    const sev = filterBtn.dataset.sev;
    outputContent.querySelectorAll('.sev-filter').forEach((b) => b.classList.toggle('active', b === filterBtn));
    outputContent.querySelectorAll('.finding-card').forEach((card) => {
      card.classList.toggle('is-hidden', sev !== 'all' && card.dataset.sev !== sev);
    });
    return;
  }

  const actionBtn = e.target.closest('[data-action]');
  if (!actionBtn) return;

  if (actionBtn.dataset.action === 'restore-sample') {
    restoreSample();
  } else if (actionBtn.dataset.action === 'ask-fix') {
    attachContextToggle.checked = true;
    const issues = (lastResult?.findings || [])
      .filter((f) => f.severity !== 'Info')
      .map((f, i) => `${i + 1}. [${f.severity}] ${f.issue.replace(/`/g, '')}`)
      .join('\n');
    assistantSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    sendAssistantQuestion(
      `Explica paso a paso cómo corregir estos hallazgos del código del editor y muestra la versión mejorada:\n${issues || 'Revisa el código y sugiere mejoras.'}`
    );
  }
});

resetOrbitBtn?.addEventListener('click', () => {
  core3d?.resetOrbit();
});

toggle3dBtn.addEventListener('click', () => {
  const next = core3d ? core3d.setEnabled(!core3d.isEnabled()) : false;
  backdrop3d?.setEnabled(next);
  toggle3dLabel.textContent = next ? '3D Activo' : '3D Pausado';
});

document.querySelectorAll('.view-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.view;
    document.querySelectorAll('.view-tab').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderActiveView();
  });
});

copyBtn.addEventListener('click', async () => {
  if (!lastResult?.markdown) return;
  await navigator.clipboard.writeText(lastResult.markdown);
  showToast('Reporte copiado al portapapeles.', 'success');
});

exportBtn.addEventListener('click', () => {
  if (!lastResult?.markdown) return;
  const blob = new Blob([lastResult.markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `diagnostico-${selectedSkillId || 'infomentor'}.md`;
  link.click();
  URL.revokeObjectURL(url);
  showToast(`Reporte exportado como ${link.download}`, 'success');
});

// Eventos del Asistente IA
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendAssistantQuestion();
});

chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendAssistantQuestion();
  }
});

document.querySelectorAll('.quick-prompt-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sendAssistantQuestion(btn.dataset.prompt || btn.textContent);
  });
});

resetChatBtn.addEventListener('click', () => {
  initWelcomeMessage();
  chatStatusMeta.textContent = 'Conversación reiniciada · Ingeniería Informática';
});

// Modal de Gemini API
openApiModalBtn.addEventListener('click', () => {
  apiModal.classList.remove('hidden');
});

closeApiModalBtn.addEventListener('click', () => {
  apiModal.classList.add('hidden');
});

saveApiConfigBtn.addEventListener('click', () => {
  const hasKey = Boolean(apiKeyInput.value.trim());
  if (hasKey) engineStatus.textContent = 'Modo Híbrido (Gemini + Local)';
  apiModal.classList.add('hidden');
  showToast('Configuración aplicada.', 'success');
  runAnalysis({ useAI: true });
});

apiModal.addEventListener('click', (e) => {
  if (e.target === apiModal) apiModal.classList.add('hidden');
});

toggleKeyBtn.addEventListener('click', () => {
  const hidden = apiKeyInput.type === 'password';
  apiKeyInput.type = hidden ? 'text' : 'password';
  toggleKeyBtn.textContent = hidden ? 'Ocultar' : 'Mostrar';
});

runBtn.addEventListener('click', () => runAnalysis({ useAI: true }));

/* =========================================================
   Experiencia de usuario: atajos, modales, chat y navegación
   ========================================================= */
function openModal(modal) {
  modal?.classList.remove('hidden');
  modal?.querySelector('input, button')?.focus();
}

function closeAllModals() {
  [apiModal, shortcutsModal].forEach((m) => m?.classList.add('hidden'));
}

openShortcutsBtn?.addEventListener('click', () => openModal(shortcutsModal));
shortcutsModal?.addEventListener('click', (e) => {
  if (e.target === shortcutsModal || e.target.closest('[data-close-modal]')) {
    shortcutsModal.classList.add('hidden');
  }
});

document.addEventListener('keydown', (e) => {
  const typing = ['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName);

  if (e.key === 'Escape') {
    closeAllModals();
    return;
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    assistantSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => chatInput.focus(), 300);
    return;
  }

  if (e.altKey && ['1', '2', '3'].includes(e.key)) {
    const target = skills[Number(e.key) - 1];
    if (target) {
      e.preventDefault();
      selectSkill(target.id, true);
      showToast(`Módulo activo: ${target.shortName || target.name}`, 'info', 1600);
    }
    return;
  }

  if (e.altKey && e.key.toLowerCase() === 't') {
    e.preventDefault();
    toggleTheme();
    return;
  }

  if (!typing && e.key === '?') {
    e.preventDefault();
    openModal(shortcutsModal);
  }
});

// Compositor del chat: altura automática y contador de caracteres
function resizeChatInput() {
  chatInput.style.height = 'auto';
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 140)}px`;
  if (chatCounter) {
    const len = chatInput.value.length;
    chatCounter.textContent = `${len} / 2000`;
    chatCounter.classList.toggle('near-limit', len > 1800);
  }
}

chatInput.addEventListener('input', resizeChatInput);
chatForm.addEventListener('submit', () => setTimeout(resizeChatInput, 0));

// Guía de inicio rápido para la primera visita
if (onboardingStrip && !localStorage.getItem('infomentor-onboarded')) {
  onboardingStrip.classList.remove('hidden');
}
dismissOnboardingBtn?.addEventListener('click', () => {
  onboardingStrip.classList.add('hidden');
  localStorage.setItem('infomentor-onboarded', '1');
});

liveToggle?.addEventListener('change', () => {
  showToast(liveToggle.checked ? 'Análisis en vivo activado.' : 'Análisis en vivo desactivado.', 'info', 1600);
  if (liveToggle.checked) runAnalysis({ useAI: false, silent: true });
});

// Botón volver arriba
window.addEventListener(
  'scroll',
  () => {
    backToTopBtn?.classList.toggle('visible', window.scrollY > 500);
  },
  { passive: true }
);
backToTopBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

init();

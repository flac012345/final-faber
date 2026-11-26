/**
 * Skill 1: Analizador de Complejidad y Código (code-analyzer)
 * Realiza análisis léxico/estructural para estimar complejidad Big-O,
 * complejidad ciclomática de McCabe, anti-patrones y mejoras sugeridas.
 */

export const metadata = {
  id: 'code-analyzer',
  name: 'Analizador de Complejidad y Código',
  shortName: 'Complejidad & Código',
  category: 'Algoritmos y Estructuras de Datos',
  description:
    'Estima complejidad temporal y espacial (Big-O), calcula la complejidad ciclomática, detecta code smells y propone optimizaciones algorítmicas.',
  sampleInput: `function encontrarDuplicados(arr) {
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
};

/**
 * Calcula la profundidad máxima de anidamiento de bucles y si existe recursión.
 */
function analyzeLoopAndRecursion(code) {
  const lines = code.split(/\r?\n/);
  const fnNames = [];

  const fnDeclRegex = /\b(?:function|def)\s+([a-zA-Z_$][\w$]*)\s*\(/g;
  let match;
  while ((match = fnDeclRegex.exec(code)) !== null) {
    fnNames.push(match[1]);
  }

  let braceDepth = 0;
  const loopStack = [];
  let maxLoopDepth = 0;
  let totalLoops = 0;

  // Seguimiento básico por llaves para lenguajes C-like y por indentación para Python
  const isPython = /\bdef\s+\w+\s*\(/.test(code) && !/\{/.test(code);

  if (isPython) {
    const indentStack = [];
    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const indent = rawLine.search(/\S/);
      while (indentStack.length > 0 && indent <= indentStack[indentStack.length - 1]) {
        indentStack.pop();
      }
      if (/^(for|while)\b/.test(trimmed)) {
        totalLoops++;
        indentStack.push(indent);
        maxLoopDepth = Math.max(maxLoopDepth, indentStack.length);
      }
    }
  } else {
    // Tokenización de código C-like para soportar tanto múltiples líneas como una sola línea
    const stripped = code
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');

    const tokenRegex = /\b(?:for|while|do)\b|\{|\}/g;
    let tok;
    while ((tok = tokenRegex.exec(stripped)) !== null) {
      const value = tok[0];
      if (value === '{') {
        braceDepth++;
      } else if (value === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
        while (loopStack.length > 0 && braceDepth <= loopStack[loopStack.length - 1]) {
          loopStack.pop();
        }
      } else {
        // Evitar contar `do { ... } while (...)` doble como dos bucles anidados si sigue a `}`
        const before = stripped.slice(Math.max(0, tok.index - 12), tok.index).trim();
        if (value === 'while' && before.endsWith('}')) {
          continue;
        }
        totalLoops++;
        loopStack.push(braceDepth);
        maxLoopDepth = Math.max(maxLoopDepth, loopStack.length);
      }
    }
  }

  // Detección de recursión directa (más de 1 aparición del nombre de función como llamada)
  const recursiveFunctions = [];
  for (const name of fnNames) {
    const callRegex = new RegExp(`\\b${name}\\s*\\(`, 'g');
    const matches = code.match(callRegex) || [];
    if (matches.length >= 2) {
      recursiveFunctions.push(name);
    }
  }

  const hasBinaryHalving = /(\/=\s*2|>>\s*1|Math\.floor\([^)]*\/\s*2\)|\/\/\s*2)/.test(code);
  const hasSort = /\.(sort|sorted)\s*\(/.test(code);
  const hasExtraCollection = /(new\s+(Set|Map|Array)|\[\s*\]|\{\s*\}|\bdict\(|\bset\()/.test(code);

  return {
    maxLoopDepth,
    totalLoops,
    recursiveFunctions,
    hasBinaryHalving,
    hasSort,
    hasExtraCollection,
    language: isPython ? 'Python' : 'JavaScript / C-like'
  };
}

/**
 * Estima la complejidad Big-O temporal y espacial a partir de señales estructurales.
 */
function estimateBigO(metrics) {
  let time = 'O(1)';
  let space = 'O(1)';
  let rationale = [];

  if (metrics.recursiveFunctions.length > 0) {
    // Heurística: 2+ llamadas recursivas en el cuerpo suele indicar O(2^n) salvo divide y vencerás con partición
    time = metrics.hasBinaryHalving ? 'O(log n)' : 'O(2^n) o O(n) según ramificación recursiva';
    space = 'O(n) por pila de llamadas (Call Stack)';
    rationale.push(`Recursión detectada en: ${metrics.recursiveFunctions.join(', ')}.`);
  } else if (metrics.maxLoopDepth >= 3) {
    time = `O(n^${metrics.maxLoopDepth})`;
    rationale.push(`Se detectaron ${metrics.maxLoopDepth} niveles de bucles anidados.`);
  } else if (metrics.maxLoopDepth === 2) {
    time = 'O(n^2)';
    rationale.push('Dos niveles de bucles anidados (crecimiento cuadrático).');
  } else if (metrics.maxLoopDepth === 1) {
    if (metrics.hasBinaryHalving) {
      time = 'O(log n)';
      rationale.push('Bucle único con reducción a la mitad del espacio de búsqueda.');
    } else if (metrics.hasSort) {
      time = 'O(n log n)';
      rationale.push('Uso de ordenamiento combinado con recorrido lineal.');
    } else {
      time = 'O(n)';
      rationale.push('Un nivel de iteración proporcional al tamaño de entrada.');
    }
  } else if (metrics.hasSort) {
    time = 'O(n log n)';
    rationale.push('Operación de ordenamiento incorporada.');
  } else {
    rationale.push('Operaciones secuenciales constantes sin bucles ni recursión.');
  }

  if (metrics.hasExtraCollection && space === 'O(1)') {
    space = 'O(n)';
    rationale.push('Asigna estructuras de datos auxiliares proporcionales a la entrada.');
  }

  return { time, space, rationale };
}

/**
 * Calcula la complejidad ciclomática de McCabe: M = 1 + puntos de decisión.
 */
function computeCyclomaticComplexity(code) {
  const decisionTokens =
    code.match(/\b(if|else\s+if|elif|for|while|case|catch)\b|&&|\|\||\?/g) || [];
  const complexity = 1 + decisionTokens.length;
  let risk = 'Bajo (código simple y testeable)';
  if (complexity > 10 && complexity <= 20) risk = 'Moderado (conviene refactorizar)';
  else if (complexity > 20) risk = 'Alto (propenso a errores, dividir en submódulos)';
  return { complexity, decisionPoints: decisionTokens.length, risk };
}

/**
 * Detecta code smells y malas prácticas frecuentes.
 */
function detectCodeSmells(code, metrics) {
  const findings = [];
  if (/\bvar\s+/.test(code)) {
    findings.push({
      severity: 'Media',
      issue: 'Uso de `var` en lugar de `const`/`let`',
      recommendation: 'Reemplazar `var` por `const` (inmutable) o `let` (ámbito de bloque) para evitar hoisting inesperado.'
    });
  }
  if (/[^=!<>]==[^=]/.test(code)) {
    findings.push({
      severity: 'Media',
      issue: 'Comparación débil (`==`)',
      recommendation: 'Utilizar igualdad estricta (`===`) para evitar coerción implícita de tipos.'
    });
  }
  if (/\.includes\s*\(/.test(code) && metrics.maxLoopDepth >= 1) {
    findings.push({
      severity: 'Alta',
      issue: 'Búsqueda lineal (`.includes()`) dentro de un bucle',
      recommendation: 'Usar un `Set` (`.has()`) para reducir cada búsqueda de O(n) a O(1) promedio.'
    });
  }
  if (metrics.maxLoopDepth >= 2) {
    findings.push({
      severity: 'Alta',
      issue: 'Anidamiento cuadrático o superior de bucles',
      recommendation: 'Evaluar el uso de tablas hash (`Map`/`Set`), punteros dobles o preordenamiento para bajar a O(n) u O(n log n).'
    });
  }
  if (/console\.log\s*\(/.test(code)) {
    findings.push({
      severity: 'Baja',
      issue: 'Sentencias de depuración `console.log` activas',
      recommendation: 'Eliminar trazas de depuración o usar un logger estructurado en producción.'
    });
  }
  if (findings.length === 0) {
    findings.push({
      severity: 'Info',
      issue: 'Sin anti-patrones críticos detectados',
      recommendation: 'El fragmento mantiene una estructura limpia a nivel estático.'
    });
  }
  return findings;
}

export function runLocalAnalysis(input) {
  const code = (input || '').trim();
  if (!code) {
    throw new Error('Debes ingresar código fuente para analizar.');
  }

  const linesCount = code.split(/\r?\n/).length;
  const loopMetrics = analyzeLoopAndRecursion(code);
  const bigO = estimateBigO(loopMetrics);
  const cyclomatic = computeCyclomaticComplexity(code);
  const smells = detectCodeSmells(code, loopMetrics);

  const markdown = [
    `## Reporte de Análisis de Complejidad y Código`,
    ``,
    `### 1. Métricas Generales`,
    `- **Lenguaje detectado:** ${loopMetrics.language}`,
    `- **Líneas de código (LOC):** ${linesCount}`,
    `- **Profundidad máxima de bucles:** ${loopMetrics.maxLoopDepth} (Total bucles: ${loopMetrics.totalLoops})`,
    `- **Complejidad Temporal Estimada:** \`${bigO.time}\``,
    `- **Complejidad Espacial Estimada:** \`${bigO.space}\``,
    `- **Complejidad Ciclomática (McCabe):** \`${cyclomatic.complexity}\` — *${cyclomatic.risk}*`,
    ``,
    `### 2. Justificación Algorítmica`,
    ...bigO.rationale.map((r) => `- ${r}`),
    ``,
    `### 3. Hallazgos y Code Smells`,
    ...smells.map(
      (s) => `- **[${s.severity}] ${s.issue}:** ${s.recommendation}`
    )
  ].join('\n');

  return {
    skill: metadata.id,
    metrics: {
      language: loopMetrics.language,
      linesCount,
      maxLoopDepth: loopMetrics.maxLoopDepth,
      totalLoops: loopMetrics.totalLoops,
      timeComplexity: bigO.time,
      spaceComplexity: bigO.space,
      cyclomaticComplexity: cyclomatic.complexity
    },
    rationale: bigO.rationale,
    cyclomaticRisk: cyclomatic.risk,
    findings: smells,
    markdown
  };
}

export function buildLLMPrompt(input, localResult) {
  return `Eres un profesor experto de Ingeniería Informática especializado en Algoritmos, Estructuras de Datos y Calidad de Código.
Analiza el siguiente código fuente en español. Apóyate en estas métricas estáticas preliminares:
- Complejidad temporal estimada: ${localResult.metrics.timeComplexity}
- Complejidad espacial estimada: ${localResult.metrics.spaceComplexity}
- Complejidad ciclomática: ${localResult.metrics.cyclomaticComplexity}

Entrega en Markdown claro:
1. Confirmación o corrección rigurosa de la complejidad Big-O (mejor caso, promedio y peor caso).
2. Explicación paso a paso de los cuellos de botella.
3. Versión refactorizada y optimizada del código con comentarios breves.

Código a analizar:
\`\`\`
${input}
\`\`\``;
}

/**
 * Skill 3: Generador de Pruebas Unitarias y Casos Borde (test-engineer)
 * Extrae firmas de funciones, detecta condiciones límite y genera
 * suites ejecutables con `node:test` o `pytest` junto a su matriz de casos.
 */

export const metadata = {
  id: 'test-engineer',
  name: 'Generador de Pruebas Unitarias y Casos Borde',
  shortName: 'Pruebas & Casos Borde',
  category: 'Ingeniería de Software y QA',
  description:
    'Analiza funciones y parámetros para identificar casos borde, ramas lógicas y generar suites de pruebas unitarias listas para ejecutar.',
  sampleInput: `export function calcularPromedioPonderado(notas, pesos) {
  if (!Array.isArray(notas) || !Array.isArray(pesos)) {
    throw new TypeError('Las notas y pesos deben ser arreglos');
  }
  if (notas.length === 0 || notas.length !== pesos.length) {
    throw new Error('Los arreglos deben tener la misma longitud y no estar vacíos');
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
};

/**
 * Extrae firmas de funciones en JavaScript o Python.
 */
function extractFunctions(code) {
  const functions = [];
  const isPython = /\bdef\s+\w+\s*\(/.test(code) && !/\{/.test(code);

  if (isPython) {
    const pyRegex = /^\s*def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:/gm;
    let m;
    while ((m = pyRegex.exec(code)) !== null) {
      const params = m[2]
        .split(',')
        .map((p) => p.trim().split(':')[0].split('=')[0].trim())
        .filter((p) => p && p !== 'self' && p !== 'cls');
      functions.push({ name: m[1], params, language: 'Python' });
    }
  } else {
    const jsDecl = /\b(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][\w$]*)\s*\(([^)]*)\)/g;
    let m;
    while ((m = jsDecl.exec(code)) !== null) {
      const params = m[2]
        .split(',')
        .map((p) => p.trim().split('=')[0].trim())
        .filter(Boolean);
      functions.push({ name: m[1], params, language: 'JavaScript' });
    }

    const jsArrow = /\b(?:export\s+)?(?:const|let)\s+([a-zA-Z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/g;
    while ((m = jsArrow.exec(code)) !== null) {
      const params = m[2]
        .split(',')
        .map((p) => p.trim().split('=')[0].trim())
        .filter(Boolean);
      functions.push({ name: m[1], params, language: 'JavaScript' });
    }
  }

  return { functions, language: isPython ? 'Python' : 'JavaScript' };
}

/**
 * Infiere casos borde relevantes según patrones del cuerpo de la función.
 */
function inferEdgeCases(code, fn) {
  const cases = [
    { type: 'Nominal', description: 'Entrada válida estándar dentro del dominio esperado.' }
  ];

  if (/Array\.isArray|\.length|\[.*\]|\blen\(/.test(code) || fn.params.some((p) => /arr|list|notas|items|pesos/i.test(p))) {
    cases.push({ type: 'Límite', description: 'Arreglos o colecciones vacías (`[]`) o de un solo elemento.' });
    cases.push({ type: 'Error', description: 'Arreglos con longitudes desiguales o tipos no iterables (`null`, `undefined`).' });
  }
  if (/\/\s*\w+|total|divisor|denominador/i.test(code)) {
    cases.push({ type: 'Error', description: 'División por cero o suma de pesos/denominadores igual a `0`.' });
  }
  if (/throw\s+new|raise\s+/i.test(code)) {
    cases.push({ type: 'Excepción', description: 'Validar que las excepciones esperadas se lancen con mensajes claros.' });
  }
  if (/<=\s*0|<\s*0|negativ/i.test(code) || fn.params.some((p) => /edad|precio|monto|cantidad|n\b/i.test(p))) {
    cases.push({ type: 'Límite', description: 'Valores numéricos en frontera (`0`, `-1`, valores decimales o muy grandes).' });
  }
  if (/null|undefined|None/.test(code)) {
    cases.push({ type: 'Límite', description: 'Argumentos nulos (`null` / `undefined` / `None`).' });
  }

  return cases;
}

/**
 * Genera código de suite de pruebas unitarias para cada función detectada.
 */
function generateTestSuite(functions, language, code) {
  if (functions.length === 0) {
    return '// No se detectaron firmas de funciones explícitas. Asegúrate de declarar `function nombre(...)` o `def nombre(...)`.';
  }

  if (language === 'Python') {
    const blocks = ['import pytest', ''];
    for (const fn of functions) {
      const sampleArgs = fn.params.map(() => '1').join(', ');
      blocks.push(`def test_${fn.name}_caso_nominal():`);
      blocks.push(`    # Arrange & Act`);
      blocks.push(`    resultado = ${fn.name}(${sampleArgs})`);
      blocks.push(`    # Assert`);
      blocks.push(`    assert resultado is not None`);
      blocks.push('');
      if (/raise\s+/i.test(code)) {
        blocks.push(`def test_${fn.name}_entrada_invalida():`);
        blocks.push(`    with pytest.raises(Exception):`);
        blocks.push(`        ${fn.name}(${fn.params.map(() => 'None').join(', ')})`);
        blocks.push('');
      }
    }
    return blocks.join('\n');
  }

  const blocks = [
    `import test from 'node:test';`,
    `import assert from 'node:assert/strict';`,
    `// import { ${functions.map((f) => f.name).join(', ')} } from './modulo.js';`,
    ''
  ];

  for (const fn of functions) {
    const isArrayLike = fn.params.some((p) => /arr|list|notas|items|pesos/i.test(p));
    const nominalArgs = fn.params
      .map((p) => (isArrayLike || /arr|list|notas|pesos|items/i.test(p) ? '[10, 20]' : '10'))
      .join(', ');
    const invalidArgs = fn.params.map(() => 'null').join(', ');

    blocks.push(`test('${fn.name} - debe resolver correctamente el caso nominal', () => {`);
    blocks.push(`  const resultado = ${fn.name}(${nominalArgs});`);
    blocks.push(`  assert.ok(resultado !== undefined);`);
    blocks.push(`});`);
    blocks.push('');

    if (/throw\s+new/i.test(code)) {
      blocks.push(`test('${fn.name} - debe lanzar error ante entradas inválidas', () => {`);
      blocks.push(`  assert.throws(() => ${fn.name}(${invalidArgs}));`);
      blocks.push(`});`);
      blocks.push('');
    }

    if (isArrayLike) {
      const emptyArgs = fn.params.map(() => '[]').join(', ');
      blocks.push(`test('${fn.name} - debe manejar arreglos vacíos como caso borde', () => {`);
      if (/length\s*===\s*0/i.test(code)) {
        blocks.push(`  assert.throws(() => ${fn.name}(${emptyArgs}));`);
      } else {
        blocks.push(`  const resultado = ${fn.name}(${emptyArgs});`);
        blocks.push(`  assert.ok(resultado !== undefined);`);
      }
      blocks.push(`});`);
      blocks.push('');
    }
  }

  return blocks.join('\n');
}

export function runLocalAnalysis(input) {
  const code = (input || '').trim();
  if (!code) {
    throw new Error('Debes ingresar el código de la función o módulo a probar.');
  }

  const { functions, language } = extractFunctions(code);
  const allEdgeCases = [];
  for (const fn of functions) {
    allEdgeCases.push({
      functionName: fn.name,
      params: fn.params,
      cases: inferEdgeCases(code, fn)
    });
  }

  const suite = generateTestSuite(functions, language, code);
  const totalCases = allEdgeCases.reduce((acc, item) => acc + item.cases.length, 0);

  const md = [
    `## Plan y Suite de Pruebas Unitarias`,
    ``,
    `- **Lenguaje detectado:** ${language}`,
    `- **Funciones identificadas:** ${functions.length > 0 ? functions.map((f) => `\`${f.name}(${f.params.join(', ')})\``).join(', ') : 'Ninguna firma explícita'}`,
    `- **Casos de prueba sugeridos:** ${totalCases}`,
    ``
  ];

  if (allEdgeCases.length > 0) {
    md.push(`### 1. Matriz de Casos Borde Detectados`);
    for (const item of allEdgeCases) {
      md.push(`#### Función \`${item.functionName}\``);
      for (const c of item.cases) {
        md.push(`- **[${c.type}]** ${c.description}`);
      }
      md.push('');
    }
  }

  const codeLang = language === 'Python' ? 'python' : 'javascript';
  md.push(`### 2. Suite de Pruebas Generada`, `\`\`\`${codeLang}\n${suite}\n\`\`\``);

  return {
    skill: metadata.id,
    metrics: {
      language,
      functionsDetected: functions.length,
      edgeCasesCount: totalCases
    },
    functions,
    edgeCases: allEdgeCases,
    suite,
    markdown: md.join('\n')
  };
}

export function buildLLMPrompt(input, localResult) {
  return `Eres un Ingeniero QA Senior y mentor de Ingeniería de Software.
A partir del siguiente código (${localResult.metrics.language}) y las ${localResult.metrics.functionsDetected} función(es) detectada(s), genera en español:
1. Matriz completa de partición de equivalencia y valores límite.
2. Suite de pruebas unitarias completa, lista para ejecutar (${localResult.metrics.language === 'Python' ? 'pytest' : 'node:test + node:assert/strict'}), cubriendo casos nominales, borde y errores.
3. Recomendaciones de testabilidad / desacoplamiento si aplica.

Código fuente:
\`\`\`
${input}
\`\`\``;
}


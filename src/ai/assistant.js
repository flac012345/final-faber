/**
 * Asistente Especializado de IA en Ingeniería Informática
 * Garantiza respuestas técnicas claras, estructuradas, profesionales,
 * completamente libres de asteriscos, símbolos de Markdown crudo o emoticones.
 */

import { callGeminiAPI } from './engine.js';

export const CS_SYSTEM_INSTRUCTION = `Eres InfoMentor, un ingeniero informático senior y docente universitario especializado exclusivamente en la carrera de Ingeniería Informática.

Dominios de especialidad:
1. Algoritmos, estructuras de datos, complejidad computacional y matemáticas discretas.
2. Bases de datos relacionales y NoSQL, modelado entidad-relación, normalización y optimización SQL.
3. Ingeniería de software, arquitectura limpia, patrones de diseño, principios SOLID y pruebas automatizadas.
4. Sistemas operativos, concurrencia, redes de computadores, seguridad informática, compiladores y desarrollo web o backend.

Reglas estrictas de redacción y formato:
1. Responde siempre en español con tono profesional, preciso, claro y bien estructurado.
2. NUNCA uses asteriscos (* ni **) bajo ninguna circunstancia.
3. NUNCA uses almohadillas (#), guiones bajos decorativos (_), comillas invertidas de Markdown ni emoticones.
4. Organiza la explicación mediante párrafos breves, encabezados claros terminados en dos puntos (por ejemplo: Concepto principal:, Análisis técnico:, Pasos recomendados:, Ejemplo aplicado:) y listas numeradas (1., 2., 3.).
5. Si necesitas indicar multiplicación matemática, utiliza el símbolo × en lugar del asterisco.
6. Si la consulta está completamente fuera del ámbito de la Ingeniería Informática, indícalo con cortesía y ofrece orientación en áreas tecnológicas o computacionales.`;

/**
 * Limpieza determinista de salida: elimina asteriscos, encabezados Markdown,
 * comillas invertidas y emoticones, preservando una estructura editorial limpia.
 */
export function sanitizeProfessionalText(rawText) {
  if (!rawText) return '';

  let text = String(rawText).replace(/\r\n/g, '\n');

  // Eliminar delimitadores de bloques de código Markdown conservando el contenido
  text = text.replace(/```[a-zA-Z0-9_-]*\n?/g, '');
  text = text.replace(/```/g, '');

  // Eliminar almohadillas de encabezados Markdown al inicio de línea
  text = text.replace(/^[ \t]*#{1,6}[ \t]+/gm, '');

  // Convertir viñetas de asterisco al inicio de línea a guion tipográfico limpio
  text = text.replace(/^[ \t]*\*[ \t]+/gm, '– ');

  // Quitar énfasis de negrita/cursiva Markdown (**texto**, __texto__, *texto*)
  text = text.replace(/\*\*(.+?)\*\*/gs, '$1');
  text = text.replace(/__(.+?)__/gs, '$1');
  text = text.replace(/(?<!\w)\*([^*\n]+)\*(?!\w)/g, '$1');

  // Reemplazar multiplicaciones espaciadas con signo tipográfico y retirar cualquier asterisco residual
  text = text.replace(/(\w|\))\s*\*\s*(\w|\()/g, '$1 × $2');
  text = text.replace(/\*/g, '');

  // Eliminar comillas invertidas inline de Markdown
  text = text.replace(/`/g, '');

  // Eliminar emoticones / pictogramas Unicode
  text = text.replace(/\p{Extended_Pictographic}/gu, '');

  // Normalizar espacios múltiples y saltos excesivos
  text = text.replace(/[ \t]{2,}/g, (match, offset, str) => {
    const prevNewline = str.lastIndexOf('\n', offset);
    const isIndent = str.slice(prevNewline + 1, offset).trim().length === 0;
    return isIndent ? match : ' ';
  });
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}

/**
 * Respuesta local profesional de respaldo si no hay conectividad con el servicio externo.
 */
function buildOfflineFallback(message, contextCode, errorDetail) {
  const lower = message.toLowerCase();
  const lines = [];

  if (/big-?o|complejidad|algoritm|ordenamiento|recurs|tabla hash|hash/i.test(lower)) {
    lines.push(
      'Orientación técnica sobre análisis de algoritmos:',
      '1. Identifica las operaciones dominantes y cuántos niveles de iteración dependen del tamaño de entrada n.',
      '2. Para reducir soluciones cuadráticas O(n²) a tiempo lineal O(n), sustituye búsquedas internas repetidas por estructuras hash como Map o Set.',
      '3. En algoritmos recursivos con subproblemas repetidos, aplica programación dinámica o memoización para evitar crecimiento exponencial O(2ⁿ).'
    );
  } else if (/sql|base de datos|normalizaci|clave for[aá]nea|indice|índice|join|ddl/i.test(lower)) {
    lines.push(
      'Orientación técnica sobre bases de datos relacionales:',
      '1. Verifica la Primera Forma Normal garantizando atributos atómicos y una clave primaria definida en cada tabla.',
      '2. Aplica la Tercera Forma Normal separando atributos descriptivos repetitivos hacia tablas catálogo referenciadas por clave foránea.',
      '3. Crea índices B-Tree sobre columnas utilizadas frecuentemente en cláusulas JOIN, WHERE y ORDER BY, y evita consultas con selección indiscriminada de columnas.'
    );
  } else if (/prueba|test|solid|arquitectura|patron|patrón|clean/i.test(lower)) {
    lines.push(
      'Orientación técnica sobre ingeniería de software y pruebas:',
      '1. Estructura cada prueba unitaria siguiendo el patrón Preparar, Actuar y Verificar.',
      '2. Incluye siempre casos nominales, valores frontera (cero, negativos, colecciones vacías) y manejo explícito de excepciones.',
      '3. Mantén funciones con responsabilidad única para reducir la complejidad ciclomática y facilitar la verificación aislada.'
    );
  } else {
    lines.push(
      'Asistencia técnica en Ingeniería Informática:',
      'Tu consulta fue recibida por InfoMentor AI. En este momento no se pudo establecer conexión con el modelo generativo en la nube, pero puedes continuar utilizando los tres módulos locales de análisis estático o reintentar cuando haya conectividad.'
    );
  }

  if (contextCode) {
    lines.push(
      '',
      'Contexto adjunto detectado: Se recibió el fragmento activo del editor para su evaluación en cuanto se restablezca el enlace con el motor generativo.'
    );
  }

  if (errorDetail) {
    lines.push('', `Detalle técnico de conexión: ${errorDetail}`);
  }

  return sanitizeProfessionalText(lines.join('\n'));
}

/**
 * Procesa una pregunta al Asistente de Ingeniería Informática.
 */
export async function askAssistant({
  message,
  history = [],
  contextCode = '',
  skillId = '',
  apiKey,
  model
}) {
  const cleanMessage = (message || '').trim();
  if (!cleanMessage) {
    throw new Error('Debes escribir una consulta para el asistente de Ingeniería Informática.');
  }

  const startMs = Date.now();
  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();

  // Construir historial multi-turno limpio (máximo últimos 8 turnos)
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((item) => item && (item.role === 'user' || item.role === 'model') && item.text)
        .map((item) => ({
          role: item.role,
          parts: [{ text: String(item.text).slice(0, 2000) }]
        }))
    : [];

  let composedUserPrompt = cleanMessage;
  if (contextCode && contextCode.trim()) {
    composedUserPrompt = `Consulta del usuario:\n${cleanMessage}\n\nCódigo o esquema actualmente abierto en el editor (módulo ${skillId || 'general'}):\n${contextCode.trim().slice(0, 3500)}`;
  }

  const contents = [
    ...safeHistory,
    { role: 'user', parts: [{ text: composedUserPrompt }] }
  ];

  if (!effectiveKey) {
    return {
      reply: buildOfflineFallback(cleanMessage, contextCode, 'No hay clave de API configurada.'),
      mode: 'Respaldo Local (Sin API Key)',
      modelUsed: 'motor-local',
      elapsedMs: Date.now() - startMs,
      warning: 'Configura una clave de Gemini API para obtener respuestas generativas completas.'
    };
  }

  try {
    const aiRes = await callGeminiAPI({
      apiKey: effectiveKey,
      model,
      contents,
      systemInstruction: CS_SYSTEM_INSTRUCTION,
      temperature: 0.3,
      maxOutputTokens: 1600
    });

    return {
      reply: sanitizeProfessionalText(aiRes.text),
      mode: `Asistente IA (${aiRes.modelUsed})`,
      modelUsed: aiRes.modelUsed,
      providerUsed: aiRes.providerUsed,
      elapsedMs: Date.now() - startMs,
      warning: null
    };
  } catch (err) {
    return {
      reply: buildOfflineFallback(cleanMessage, contextCode, err.message),
      mode: 'Respaldo Local (Conexión no disponible)',
      modelUsed: 'motor-local',
      elapsedMs: Date.now() - startMs,
      warning: `No se pudo contactar al servicio de Gemini (${err.message}).`
    };
  }
}

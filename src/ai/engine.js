/**
 * Motor Híbrido de IA de InfoMentor AI
 * Orquesta las 3 skills especializadas y provee comunicación resiliente
 * con Google Gemini (compatible con claves estándar AIza... y nuevas claves AQ...
 * tanto en Generative Language API como en Vertex AI Express Mode).
 */

import * as codeAnalyzer from '../skills/code-analyzer/skill.js';
import * as sqlArchitect from '../skills/sql-architect/skill.js';
import * as testEngineer from '../skills/test-engineer/skill.js';

const SKILLS_REGISTRY = new Map([
  [codeAnalyzer.metadata.id, codeAnalyzer],
  [sqlArchitect.metadata.id, sqlArchitect],
  [testEngineer.metadata.id, testEngineer]
]);

// Cache del proveedor que respondió correctamente para acelerar llamadas sucesivas
let preferredProvider = null;

export function listSkills() {
  return Array.from(SKILLS_REGISTRY.values()).map((s) => s.metadata);
}

export function getSkill(skillId) {
  return SKILLS_REGISTRY.get(skillId) || null;
}

/**
 * Construye los candidatos de endpoint para soportar claves AIza... y AQ...
 */
function buildEndpointCandidates(apiKey, model) {
  const models = [
    ...new Set([model, 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3-flash-preview'].filter(Boolean))
  ];

  const providers = ['generativelanguage', 'vertex-express'];

  if (preferredProvider && providers.includes(preferredProvider)) {
    providers.sort((a, b) => (a === preferredProvider ? -1 : b === preferredProvider ? 1 : 0));
  }

  const candidates = [];
  for (const provider of providers) {
    for (const m of models) {
      const encoded = encodeURIComponent(m);
      const url =
        provider === 'vertex-express'
          ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encoded}:generateContent`
          : `https://generativelanguage.googleapis.com/v1beta/models/${encoded}:generateContent`;
      candidates.push({ provider, model: m, url });
    }
  }
  return candidates;
}

/**
 * Invoca Google Gemini (generateContent) con soporte de systemInstruction,
 * historial multi-turno y fallback automático entre endpoints compatibles.
 */
export async function callGeminiAPI({
  apiKey,
  model,
  prompt,
  contents,
  systemInstruction,
  temperature = 0.25,
  maxOutputTokens = 2048
}) {
  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!effectiveKey) {
    throw new Error('No se ha configurado ninguna clave de API.');
  }

  const selectedModel = (model || process.env.AI_MODEL || 'gemini-flash-latest').trim();
  const payload = {
    contents: contents || [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      maxOutputTokens
    }
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  const candidates = buildEndpointCandidates(effectiveKey, selectedModel);
  const errors = [];

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': effectiveKey
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errBody = await response.text();
        errors.push(`[${candidate.provider}/${candidate.model}] HTTP ${response.status}: ${errBody.slice(0, 160)}`);
        continue;
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('\n')
        .trim();

      if (!text) {
        errors.push(`[${candidate.provider}/${candidate.model}] Respuesta vacía`);
        continue;
      }

      preferredProvider = candidate.provider;
      return {
        text,
        modelUsed: candidate.model,
        providerUsed: candidate.provider
      };
    } catch (err) {
      errors.push(`[${candidate.provider}/${candidate.model}] ${err.message}`);
    }
  }

  throw new Error(errors[0] || 'No fue posible establecer conexión con Google Gemini.');
}

/**
 * Ejecuta una de las 3 skills sobre la entrada del usuario.
 */
export async function executeSkill({ skillId, input, apiKey, model, useAI = true }) {
  const skill = getSkill(skillId);
  if (!skill) {
    throw new Error(
      `Skill desconocida: "${skillId}". Disponibles: ${Array.from(SKILLS_REGISTRY.keys()).join(', ')}`
    );
  }

  const startMs = Date.now();
  const localResult = skill.runLocalAnalysis(input);

  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  let mode = 'Motor Local Inteligente (Offline)';
  let aiMarkdown = null;
  let aiWarning = null;

  if (useAI && effectiveKey) {
    try {
      const prompt = skill.buildLLMPrompt(input, localResult);
      const aiRes = await callGeminiAPI({ apiKey: effectiveKey, model, prompt });
      aiMarkdown = aiRes.text;
      mode = `Híbrido (Análisis Estático + ${aiRes.modelUsed})`;
    } catch (err) {
      aiWarning = `No se pudo conectar con la IA generativa (${err.message}). Se muestra el análisis local.`;
    }
  }

  const elapsedMs = Date.now() - startMs;

  return {
    skillId: skill.metadata.id,
    skillName: skill.metadata.name,
    mode,
    elapsedMs,
    metrics: localResult.metrics,
    rationale: localResult.rationale || [],
    cyclomaticRisk: localResult.cyclomaticRisk || null,
    tables: localResult.tables || [],
    mermaid: localResult.mermaid || null,
    functions: localResult.functions || [],
    edgeCases: localResult.edgeCases || [],
    suite: localResult.suite || null,
    findings: localResult.findings || [],
    markdown: aiMarkdown
      ? `${localResult.markdown}\n\n---\n\n## Análisis Profundo con IA Generativa\n\n${aiMarkdown}`
      : localResult.markdown,
    aiWarning
  };
}

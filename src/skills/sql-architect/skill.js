/**
 * Skill 2: Arquitecto de Bases de Datos y SQL (sql-architect)
 * Audita consultas SQL, valida esquemas DDL, detecta riesgos de normalización/seguridad
 * y genera diagramas Entidad-Relación en sintaxis Mermaid.
 */

export const metadata = {
  id: 'sql-architect',
  name: 'Arquitecto de Bases de Datos y SQL',
  shortName: 'Bases de Datos & SQL',
  category: 'Bases de Datos Relacionales',
  description:
    'Audita consultas SQL y scripts DDL, detecta problemas de rendimiento o integridad, verifica normalización y genera diagramas ER en Mermaid.',
  sampleInput: `CREATE TABLE estudiantes (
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
};

/**
 * Extrae definiciones de tablas y relaciones desde sentencias CREATE TABLE.
 */
function parseDDL(sql) {
  const tables = [];
  const createRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"[]?(\w+)[`"\]]?\s*\(([\s\S]*?)\)\s*;/gi;
  let match;

  while ((match = createRegex.exec(sql)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const lines = body
      .split(/,(?![^(]*\))/)
      .map((s) => s.trim())
      .filter(Boolean);

    const columns = [];
    const foreignKeys = [];
    let hasPrimaryKey = false;

    for (const line of lines) {
      if (/^PRIMARY\s+KEY/i.test(line)) {
        hasPrimaryKey = true;
        continue;
      }
      const fkMatch = line.match(
        /FOREIGN\s+KEY\s*\(\s*[`"]?(\w+)[`"]?\s*\)\s*REFERENCES\s+[`"]?(\w+)[`"]?\s*\(\s*[`"]?(\w+)[`"]?\s*\)/i
      );
      if (fkMatch) {
        foreignKeys.push({
          column: fkMatch[1],
          refTable: fkMatch[2],
          refColumn: fkMatch[3]
        });
        continue;
      }
      if (/^(CONSTRAINT|UNIQUE|CHECK|INDEX|KEY)\b/i.test(line)) {
        continue;
      }

      const colMatch = line.match(/^[`"]?(\w+)[`"]?\s+([A-Za-z]+(?:\([^)]+\))?)(.*)$/i);
      if (colMatch) {
        const colName = colMatch[1];
        const colType = colMatch[2].toUpperCase();
        const modifiers = colMatch[3] || '';
        const isPK = /PRIMARY\s+KEY/i.test(modifiers);
        const isFKInline = /REFERENCES\s+(\w+)/i.exec(modifiers);
        if (isPK) hasPrimaryKey = true;
        if (isFKInline) {
          foreignKeys.push({
            column: colName,
            refTable: isFKInline[1],
            refColumn: 'id'
          });
        }
        columns.push({
          name: colName,
          type: colType,
          isPK,
          isNotNull: /NOT\s+NULL/i.test(modifiers)
        });
      }
    }

    tables.push({ tableName, columns, foreignKeys, hasPrimaryKey });
  }

  return tables;
}

/**
 * Construye un diagrama Mermaid erDiagram a partir de las tablas parseadas.
 */
function buildMermaidER(tables) {
  if (tables.length === 0) return null;
  const lines = ['erDiagram'];
  for (const t of tables) {
    lines.push(`  ${t.tableName} {`);
    for (const c of t.columns) {
      const cleanType = c.type.replace(/[^A-Za-z0-9_]/g, '_');
      const pkTag = c.isPK ? ' PK' : '';
      lines.push(`    ${cleanType} ${c.name}${pkTag}`);
    }
    lines.push(`  }`);
    for (const fk of t.foreignKeys) {
      lines.push(`  ${fk.refTable} ||--o{ ${t.tableName} : "tiene (${fk.column})"`);
    }
  }
  return lines.join('\n');
}

/**
 * Audita sentencias SQL (DML y DDL) buscando riesgos y oportunidades de optimización.
 */
function auditSQL(sql, tables) {
  const issues = [];
  const normalized = sql.replace(/\s+/g, ' ').trim();

  if (/SELECT\s+\*/i.test(normalized)) {
    issues.push({
      severity: 'Media',
      issue: 'Uso de `SELECT *`',
      recommendation: 'Especificar explícitamente las columnas requeridas para reducir tráfico de red, E/S en disco y acoplamiento.'
    });
  }

  if (/DELETE\s+FROM\s+\w+\s*(?:;|$)/i.test(normalized) || (/DELETE\s+FROM/i.test(normalized) && !/\bWHERE\b/i.test(normalized))) {
    issues.push({
      severity: 'Crítica',
      issue: 'Sentencia `DELETE` sin cláusula `WHERE`',
      recommendation: 'Agregar una condición `WHERE` explícita para evitar el borrado total de la tabla.'
    });
  }

  if (/UPDATE\s+\w+\s+SET\b/i.test(normalized) && !/\bWHERE\b/i.test(normalized)) {
    issues.push({
      severity: 'Crítica',
      issue: 'Sentencia `UPDATE` sin cláusula `WHERE`',
      recommendation: 'Incluir filtro `WHERE` para evitar sobrescribir todos los registros.'
    });
  }

  if (/\bJOIN\b/i.test(normalized) && !/\bON\b|\bUSING\b/i.test(normalized)) {
    issues.push({
      severity: 'Alta',
      issue: '`JOIN` sin condición `ON` o `USING`',
      recommendation: 'Definir la clave de unión para prevenir un producto cartesiano accidental.'
    });
  }

  for (const t of tables) {
    if (!t.hasPrimaryKey) {
      issues.push({
        severity: 'Alta',
        issue: `La tabla \`${t.tableName}\` carece de \`PRIMARY KEY\``,
        recommendation: 'Definir una clave primaria para garantizar unicidad (1FN) e integridad referencial.'
      });
    }
    for (const fk of t.foreignKeys) {
      const indexPattern = new RegExp(`CREATE\\s+INDEX\\s+\\w+\\s+ON\\s+${t.tableName}\\s*\\(\\s*${fk.column}`, 'i');
      if (!indexPattern.test(sql)) {
        issues.push({
          severity: 'Sugerencia',
          issue: `Índice recomendado en clave foránea \`${t.tableName}.${fk.column}\``,
          recommendation: `Crear \`CREATE INDEX idx_${t.tableName}_${fk.column} ON ${t.tableName}(${fk.column});\` para acelerar los JOINs.`
        });
      }
    }
    const textCols = t.columns.filter((c) => /VARCHAR|TEXT|CHAR/i.test(c.type) && !c.isPK);
    if (textCols.some((c) => /curso|categoria|estado|ciudad|pais/i.test(c.name))) {
      issues.push({
        severity: 'Sugerencia',
        issue: `Posible oportunidad de normalización (3FN) en \`${t.tableName}\``,
        recommendation: 'Atributos repetitivos como `curso`, `categoria` o `estado` suelen extraerse a una tabla catálogo relacionada por clave foránea.'
      });
    }
  }

  if (issues.length === 0) {
    issues.push({
      severity: 'Info',
      issue: 'Consulta/Esquema conforme a buenas prácticas básicas',
      recommendation: 'Verifica planes de ejecución (`EXPLAIN ANALYZE`) sobre el motor destino con datos reales.'
    });
  }

  return issues;
}

export function runLocalAnalysis(input) {
  const text = (input || '').trim();
  if (!text) {
    throw new Error('Debes ingresar una consulta SQL, esquema DDL o descripción del modelo de datos.');
  }

  const isSQL = /\b(SELECT|CREATE\s+TABLE|INSERT|UPDATE|DELETE|ALTER\s+TABLE)\b/i.test(text);

  if (!isSQL) {
    // Modo generación de esquema base desde descripción en lenguaje natural
    const words = text
      .toLowerCase()
      .replace(/[^a-záéíóúñ0-9\s]/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !['para', 'sobre', 'sistema', 'base', 'datos', 'tabla', 'tablas', 'como', 'entre', 'donde'].includes(w));
    const entities = [...new Set(words)].slice(0, 3);
    const mainEntity = entities[0] || 'entidad_principal';
    const secEntity = entities[1] || 'registro_detalle';

    const generatedDDL = `CREATE TABLE ${mainEntity} (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ${secEntity} (
  id SERIAL PRIMARY KEY,
  ${mainEntity}_id INT NOT NULL,
  descripcion TEXT,
  FOREIGN KEY (${mainEntity}_id) REFERENCES ${mainEntity}(id)
);`;

    const tables = parseDDL(generatedDDL);
    const mermaid = buildMermaidER(tables);

    const markdown = [
      `## Propuesta de Arquitectura de Base de Datos (3FN)`,
      ``,
      `A partir de tu requerimiento (*"${text}"*), se propone un esquema relacional base normalizado:`,
      ``,
      `\`\`\`sql\n${generatedDDL}\n\`\`\``,
      ``,
      `### Diagrama Entidad-Relación (Mermaid)`,
      `\`\`\`mermaid\n${mermaid}\n\`\`\``,
      ``,
      `> **Tip:** Si agregas una API Key de Gemini, el modelo diseñará entidades y atributos específicos para todo el dominio descrito.`
    ].join('\n');

    return {
      skill: metadata.id,
      metrics: {
        mode: 'Diseño desde Lenguaje Natural',
        tablesDetected: tables.length,
        issuesCount: 0
      },
      tables,
      mermaid,
      findings: [],
      markdown
    };
  }

  const tables = parseDDL(text);
  const mermaid = buildMermaidER(tables);
  const issues = auditSQL(text, tables);

  const mdParts = [
    `## Auditoría de Bases de Datos y SQL`,
    ``,
    `### 1. Resumen Estructural`,
    `- **Tablas DDL detectadas:** ${tables.length}`,
    `- **Observaciones encontradas:** ${issues.length}`,
    ``
  ];

  if (tables.length > 0) {
    mdParts.push(`### 2. Tablas Analizadas`);
    for (const t of tables) {
      mdParts.push(
        `- **\`${t.tableName}\`**: ${t.columns.length} columnas, ${t.foreignKeys.length} clave(s) foránea(s), PK: ${t.hasPrimaryKey ? 'Sí' : 'No'}`
      );
    }
    mdParts.push('');
  }

  mdParts.push(`### 3. Hallazgos, Seguridad y Normalización`);
  for (const item of issues) {
    mdParts.push(`- **[${item.severity}] ${item.issue}:** ${item.recommendation}`);
  }

  if (mermaid) {
    mdParts.push('', `### 4. Diagrama Entidad-Relación (Mermaid)`, `\`\`\`mermaid\n${mermaid}\n\`\`\``);
  }

  return {
    skill: metadata.id,
    metrics: {
      mode: 'Auditoría SQL / DDL',
      tablesDetected: tables.length,
      issuesCount: issues.length
    },
    tables,
    mermaid,
    findings: issues,
    markdown: mdParts.join('\n')
  };
}

export function buildLLMPrompt(input, localResult) {
  return `Eres un Arquitecto Senior de Bases de Datos y docente universitario de Ingeniería Informática.
Analiza la siguiente entrada SQL o requerimiento de modelado en español.
Contexto estático detectado: tablas=${localResult.metrics.tablesDetected}, hallazgos=${localResult.metrics.issuesCount}.

Proporciona en Markdown:
1. Evaluación de normalización (1FN, 2FN, 3FN) y diseño relacional.
2. Optimización de consultas e índices recomendados.
3. Script SQL mejorado listo para PostgreSQL/MySQL y diagrama Mermaid \`erDiagram\`.

Entrada:
\`\`\`sql
${input}
\`\`\``;
}


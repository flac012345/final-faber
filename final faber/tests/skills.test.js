import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { executeSkill, listSkills } from '../src/ai/engine.js';
import { sanitizeProfessionalText } from '../src/ai/assistant.js';
import { handleRequest } from '../src/server.js';

function createMockReq(method, url, jsonBody) {
  const payload = jsonBody !== undefined ? JSON.stringify(jsonBody) : '';
  const stream = Readable.from(payload ? [Buffer.from(payload, 'utf8')] : []);
  stream.method = method;
  stream.url = url;
  return stream;
}

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    writeHead(status, headers = {}) {
      this.statusCode = status;
      this.headers = headers;
    },
    end(chunk = '') {
      this.body = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
    }
  };
  return res;
}

test('listSkills devuelve exactamente las 3 skills configuradas', () => {
  const skills = listSkills();
  assert.equal(skills.length, 3);
  assert.deepEqual(
    skills.map((s) => s.id),
    ['code-analyzer', 'sql-architect', 'test-engineer']
  );
});

test('Skill 1 (code-analyzer): detecta complejidad cuadrática O(n^2) y code smells', async () => {
  const sample = `function dup(arr) {
  var out = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] == arr[j] && !out.includes(arr[i])) {
        out.push(arr[i]);
      }
    }
  }
  return out;
}`;
  const res = await executeSkill({ skillId: 'code-analyzer', input: sample });
  assert.equal(res.metrics.timeComplexity, 'O(n^2)');
  assert.ok(res.metrics.cyclomaticComplexity >= 4);
  assert.ok(res.findings.some((f) => f.issue.includes('var')));
  assert.ok(res.findings.some((f) => f.issue.includes('.includes()')));
});

test('Skill 2 (sql-architect): detecta DELETE sin WHERE y genera diagrama Mermaid ER', async () => {
  const sql = `CREATE TABLE alumnos (
  id INT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL
);
CREATE TABLE notas (
  id INT PRIMARY KEY,
  alumno_id INT,
  valor INT,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id)
);
DELETE FROM notas;`;

  const res = await executeSkill({ skillId: 'sql-architect', input: sql });
  assert.equal(res.metrics.tablesDetected, 2);
  assert.ok(res.mermaid && res.mermaid.includes('erDiagram'));
  assert.ok(res.mermaid.includes('alumnos ||--o{ notas'));
  assert.ok(res.findings.some((f) => f.severity === 'Crítica' && f.issue.includes('DELETE')));
});

test('Skill 2 (sql-architect): genera esquema base desde lenguaje natural', async () => {
  const res = await executeSkill({
    skillId: 'sql-architect',
    input: 'Sistema de biblioteca para gestionar libros y prestamos'
  });
  assert.equal(res.metrics.mode, 'Diseño desde Lenguaje Natural');
  assert.ok(res.markdown.includes('CREATE TABLE'));
  assert.ok(res.mermaid.includes('erDiagram'));
});

test('Skill 3 (test-engineer): extrae firmas JS y genera suite con node:test', async () => {
  const fnCode = `export function dividir(a, b) {
  if (b === 0) throw new Error('División por cero');
  return a / b;
}`;
  const res = await executeSkill({ skillId: 'test-engineer', input: fnCode });
  assert.equal(res.metrics.language, 'JavaScript');
  assert.equal(res.metrics.functionsDetected, 1);
  assert.ok(res.markdown.includes("import test from 'node:test'"));
  assert.ok(res.markdown.includes('assert.throws'));
});

test('Motor: lanza error claro cuando la skill no existe o la entrada está vacía', async () => {
  await assert.rejects(
    () => executeSkill({ skillId: 'inexistente', input: 'abc' }),
    /Skill desconocida/
  );
  await assert.rejects(
    () => executeSkill({ skillId: 'code-analyzer', input: '   ' }),
    /Debes ingresar código fuente/
  );
});

test('Skill 1 (code-analyzer): detecta bucles anidados en una sola línea como O(n^2)', async () => {
  const oneLiner = 'for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { total++; } }';
  const res = await executeSkill({ skillId: 'code-analyzer', input: oneLiner });
  assert.equal(res.metrics.maxLoopDepth, 2);
  assert.equal(res.metrics.timeComplexity, 'O(n^2)');
});

test('Servidor HTTP: responde correctamente en /api/health, /api/skills, /api/run y /', async () => {
  const healthRes = createMockRes();
  await handleRequest(createMockReq('GET', '/api/health'), healthRes);
  assert.equal(healthRes.statusCode, 200);
  assert.equal(JSON.parse(healthRes.body).status, 'ok');

  const skillsRes = createMockRes();
  await handleRequest(createMockReq('GET', '/api/skills'), skillsRes);
  assert.equal(skillsRes.statusCode, 200);
  assert.equal(JSON.parse(skillsRes.body).skills.length, 3);

  const runRes = createMockRes();
  await handleRequest(
    createMockReq('POST', '/api/run', {
      skillId: 'code-analyzer',
      input: 'function suma(a, b) { return a + b; }'
    }),
    runRes
  );
  assert.equal(runRes.statusCode, 200);
  assert.equal(JSON.parse(runRes.body).metrics.timeComplexity, 'O(1)');

  const htmlRes = createMockRes();
  await handleRequest(createMockReq('GET', '/'), htmlRes);
  assert.equal(htmlRes.statusCode, 200);
  assert.ok(htmlRes.body.includes('InfoMentor AI'));
  assert.ok(htmlRes.body.includes('core3d'));
  assert.ok(htmlRes.body.includes('backdrop3d'));

  const sceneRes = createMockRes();
  await handleRequest(createMockReq('GET', '/scene3d.js'), sceneRes);
  assert.equal(sceneRes.statusCode, 200);
  assert.match(sceneRes.headers['Content-Type'], /application\/javascript/);
  assert.ok(sceneRes.body.includes('initScene3D'));
  assert.ok(sceneRes.body.includes('initBackdrop3D'));

  const traversalRes = createMockRes();
  await handleRequest(createMockReq('GET', '/../package.json'), traversalRes);
  assert.equal(traversalRes.statusCode, 403);

  const chatRes = createMockRes();
  await handleRequest(
    createMockReq('POST', '/api/chat', {
      message: 'Explica la complejidad Big-O y tablas hash'
    }),
    chatRes
  );
  assert.equal(chatRes.statusCode, 200);
  const chatPayload = JSON.parse(chatRes.body);
  assert.ok(chatPayload.reply.length > 20);
  assert.equal(chatPayload.reply.includes('*'), false);
});

test('Asistente IA: sanitizeProfessionalText elimina asteriscos, Markdown crudo y emoticones', () => {
  const dirty = '### **Complejidad Temporal**\n* *Nota:* El costo es `O(n * m)` 🚀\n```js\nconst x = a * b;\n```';
  const clean = sanitizeProfessionalText(dirty);
  assert.equal(clean.includes('*'), false);
  assert.equal(clean.includes('#'), false);
  assert.equal(clean.includes('`'), false);
  assert.equal(/\p{Extended_Pictographic}/u.test(clean), false);
  assert.ok(clean.includes('O(n × m)'));
  assert.ok(clean.includes('Complejidad Temporal'));
});

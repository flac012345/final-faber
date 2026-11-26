# InfoMentor AI: Herramienta Modular con Inteligencia Artificial Basada en 3 Skills para Ingeniería Informática

> **Tipo de documento:** Documentación Técnica y Académica del Proyecto  
> **Área:** Ingeniería Informática / Inteligencia Artificial Aplicada a la Educación y al Desarrollo de Software  
> **Versión:** 1.0.0  

---

## Tabla de Contenidos
1. [Introducción](#1-introducción)
2. [Planteamiento del Problema](#2-planteamiento-del-problema)
3. [Justificación](#3-justificación)
4. [Objetivos](#4-objetivos)
5. [Alcance y Delimitación](#5-alcance-y-delimitación)
6. [Marco Teórico](#6-marco-teórico)
7. [Arquitectura y Diseño del Sistema](#7-arquitectura-y-diseño-del-sistema)
8. [Descripción Detallada de las 3 Skills de IA](#8-descripción-detallada-de-las-3-skills-de-ia)
9. [Implementación Técnica](#9-implementación-técnica)
10. [Manual de Instalación y Uso](#10-manual-de-instalación-y-uso)
11. [Pruebas y Validación](#11-pruebas-y-validación)
12. [Conclusiones y Trabajo Futuro](#12-conclusiones-y-trabajo-futuro)
13. [Referencias Bibliográficas](#13-referencias-bibliográficas)

---

## 1. Introducción

La formación en **Ingeniería Informática** exige que el estudiante desarrolle competencias sólidas en áreas técnicas complementarias pero altamente exigentes: el análisis formal de algoritmos y estructuras de datos, el modelado y optimización de bases de datos relacionales, y la verificación rigurosa de la calidad del software mediante pruebas unitarias.

En los últimos años, la incorporación de la **Inteligencia Artificial (IA)** y los **Modelos de Lenguaje de Gran Escala (LLM)** ha transformado la manera en que los ingenieros escriben, depuran y validan software. Sin embargo, el uso indiscriminado de asistentes conversacionales genéricos suele generar respuestas superficiales, dependientes de conexión continua a internet y poco alineadas con el rigor metodológico que exigen las asignaturas de carrera.

Con el propósito de cerrar esa brecha, se diseñó y desarrolló **InfoMentor AI**, una herramienta de software con enfoque académico-profesional construida bajo una **arquitectura modular basada en 3 Skills especializadas**:
1. **`code-analyzer`**: Analizador de Complejidad Algorítmica (Big-O), Complejidad Ciclomática y Calidad de Código.
2. **`sql-architect`**: Arquitecto de Bases de Datos Relacionales, Auditoría SQL y Generación de Diagramas Entidad-Relación.
3. **`test-engineer`**: Generador de Pruebas Unitarias Automatizadas y Matriz de Casos Borde.

Además, InfoMentor AI implementa un **Motor Híbrido (Dual-Mode)**: combina un motor local determinista-heurístico (100 % funcional sin conexión y sin llaves de API) con la capacidad opcional de enriquecer el diagnóstico mediante la API de **Google Gemini**, ofreciendo tanto una interfaz web interactiva como una interfaz de línea de comandos (CLI).

---

## 2. Planteamiento del Problema

### 2.1 Situación Problemática
Durante la carrera de Ingeniería Informática, los estudiantes enfrentan dificultades recurrentes al transitar desde la escritura de código "que simplemente funciona" hacia el diseño de sistemas eficientes, mantenibles y verificables:

1. **Desconocimiento del impacto algorítmico:** Es frecuente escribir soluciones con bucles anidados innecesarios ($O(n^2)$ o superior) o búsquedas lineales repetidas sin percibir su costo computacional ni su complejidad ciclomática.
2. **Errores de diseño e integridad en Bases de Datos:** En proyectos académicos se observan consultas SQL inseguras (`DELETE`/`UPDATE` sin `WHERE`, uso abusivo de `SELECT *`), ausencia de claves primarias o índices sobre claves foráneas y violaciones de formas normales (1FN–3FN).
3. **Baja cultura de pruebas unitarias (Testing):** Muchos desarrolladores en formación omiten la creación de pruebas automatizadas o se limitan al "camino feliz" (*happy path*), dejando descubiertos casos borde críticos (`null`, arreglos vacíos, divisiones por cero, valores límite).
4. **Limitaciones de los chatbots genéricos:** Las herramientas de IA convencionales requieren conectividad permanente, carecen de análisis estático determinista previo y mezclan conceptos en conversaciones no estructuradas, dificultando el aprendizaje guiado y reproducible.

### 2.2 Formulación del Problema
> *¿Cómo diseñar e implementar una herramienta asistida por Inteligencia Artificial, modularizada en skills especializadas para Ingeniería Informática, que permita analizar complejidad de código, auditar bases de datos SQL y generar pruebas unitarias de forma estructurada, reproducible y operativa tanto en línea como sin conexión?*

### 2.3 Análisis Causa-Efecto

| Causa | Efecto en el Estudiante / Proyecto | Solución Aportada por InfoMentor AI |
| :--- | :--- | :--- |
| Falta de retroalimentación inmediata sobre Big-O y *code smells* | Algoritmos lentos y difícilmente mantenibles | Skill **`code-analyzer`** con métricas de McCabe, Big-O y hallazgos accionables |
| Dificultad para validar esquemas DDL y visualizar relaciones | Bases de datos desnormalizadas y consultas riesgosas | Skill **`sql-architect`** con auditoría SQL y generación automática de diagramas Mermaid `erDiagram` |
| Desconocimiento de cómo estructurar casos borde y *assertions* | Software frágil con fallos en producción o defensa de proyecto | Skill **`test-engineer`** con matriz de casos borde y suite ejecutable (`node:test` / `pytest`) |
| Dependencia exclusiva de APIs pagas o conectividad | Imposibilidad de demostrar o usar la herramienta en entornos cerrados | **Motor Híbrido** con analizador estático/heurístico offline + integración opcional con Gemini API |

---

## 3. Justificación

- **Justificación Académica:** Alinea el uso de la IA con tres pilares curriculares de Ingeniería Informática (Algoritmia, Bases de Datos e Ingeniería de Software), fomentando el pensamiento crítico mediante métricas objetivas en lugar de solo copiar código.
- **Justificación Técnica:** Demuestra la aplicación práctica de arquitectura modular orientada a *skills* (inspirada en agentes modernos de IA), análisis léxico/estructural sin dependencias externas pesadas y diseño de APIs REST limpias sobre Node.js.
- **Justificación Práctica:** Al operar con cero dependencias externas de terceros y contar con modo offline determinista, la herramienta puede ejecutarse de inmediato en cualquier laboratorio universitario o equipo local, y potenciarse con una clave de Gemini API cuando se requiera razonamiento generativo profundo.

---

## 4. Objetivos

### 4.1 Objetivo General
Desarrollar una herramienta de software con Inteligencia Artificial basada en una arquitectura modular de tres *skills* especializadas, orientada a fortalecer el análisis algorítmico, el diseño de bases de datos SQL y las pruebas unitarias en la carrera de Ingeniería Informática, acompañada de su documentación técnica completa.

### 4.2 Objetivos Específicos
1. **Diseñar una arquitectura modular basada en *skills*** que desacople cada dominio de conocimiento (especificación `SKILL.md` + lógica ejecutable) y permita su orquestación uniforme.
2. **Implementar la Skill 1 (`code-analyzer`)** para estimar complejidad temporal y espacial (Big-O), calcular la complejidad ciclomática de McCabe y detectar *code smells*.
3. **Implementar la Skill 2 (`sql-architect`)** para auditar sentencias SQL/DDL, verificar principios de integridad y normalización, y generar diagramas Entidad-Relación en sintaxis Mermaid.
4. **Implementar la Skill 3 (`test-engineer`)** para extraer firmas de funciones, inferir casos borde y generar código de pruebas unitarias ejecutable.
5. **Construir un Motor Híbrido de IA** que combine análisis local determinista con invocación opcional a Google Gemini API, accesible vía Interfaz Web y CLI.
6. **Validar el funcionamiento del sistema** mediante una batería de pruebas automatizadas y documentar integralmente el proyecto.

---

## 5. Alcance y Delimitación

- **Incluido en el alcance (v1.0.0):**
  - Tres *skills* especializadas: `code-analyzer`, `sql-architect` y `test-engineer`.
  - Ejecución 100 % offline mediante análisis estático y heurístico local en JavaScript/Node.js.
  - Integración opcional con la API REST de Google Gemini (`gemini-2.5-flash` u otro modelo compatible) pasando el contexto estático en el *prompt*.
  - Aplicación Web interactiva (HTML5, CSS3, JavaScript vanilla) servida localmente y herramienta CLI (`node src/cli.js`).
  - Pruebas unitarias y de integración HTTP automatizadas con `node:test`.
- **Fuera del alcance:**
  - Ejecución directa de código arbitrario de usuario en *sandbox* de contenedores o conexión directa a motores SGBD externos en producción.
  - Compiladores completos multi-archivo para análisis semántico interprocedural avanzado.

---

## 6. Marco Teórico

### 6.1 Arquitectura de Agentes Basada en *Skills*
Una **Skill** es una unidad encapsulada de conocimiento y capacidad operativa que combina instrucciones declarativas (propósito, reglas, mejores prácticas en `SKILL.md`) con herramientas o funciones deterministas. Este patrón evita *prompts* monolíticos y permite escalar asistentes de IA por dominios bien delimitados.

### 6.2 Complejidad Algorítmica (Big-O) y Complejidad Ciclomática
- **Notación Big-O:** Describe el crecimiento asintótico del tiempo de ejecución o uso de memoria respecto al tamaño de la entrada $n$ ($O(1)$, $O(\log n)$, $O(n)$, $O(n \log n)$, $O(n^2)$, $O(2^n)$).
- **Complejidad Ciclomática de McCabe ($M$):** Métrica cuantitativa introducida por Thomas McCabe (1976) que mide el número de caminos linealmente independientes en el grafo de flujo de control de un programa, calculada de forma práctica como:
  $$M = 1 + \text{número de puntos de decisión}$$
  Valores superiores a 10 indican necesidad de refactorización modular.

### 6.3 Normalización e Integridad en Bases de Datos Relacionales
El diseño relacional busca eliminar redundancias y anomalías de actualización mediante las Formas Normales (1FN: atomicidad y clave primaria; 2FN: dependencia funcional completa; 3FN: ausencia de dependencias transitivas) e integridad referencial mediante claves foráneas (`FOREIGN KEY`) e índices estratégicos.

### 6.4 Pruebas Unitarias y Análisis de Valores Límite
Las pruebas unitarias verifican unidades aisladas de código bajo el patrón **AAA (Arrange - Act - Assert)**. La técnica de **valores límite y partición de equivalencia** prioriza probar extremos del dominio (arreglos vacíos, ceros, negativos, valores nulos y excepciones) donde se concentra la mayor densidad de defectos.

---

## 7. Arquitectura y Diseño del Sistema

### 7.1 Flujo de Ejecución Híbrido

```mermaid
flowchart LR
    U["Usuario (Web UI o CLI)"] --> S["Servidor HTTP / Orquestador (src/server.js, src/cli.js)"]
    S --> E["Motor Híbrido (src/ai/engine.js)"]
    E --> K1["Skill 1: code-analyzer"]
    E --> K2["Skill 2: sql-architect"]
    E --> K3["Skill 3: test-engineer"]
    K1 --> L["Análisis Estático y Heurístico Local"]
    K2 --> L
    K3 --> L
    L --> D{"¿API Key Gemini configurada?"}
    D -- "No" --> R1["Retorna Diagnóstico Local Estructurado"]
    D -- "Sí" --> G["Construye Prompt Contextual + Llama Gemini API"]
    G --> R2["Retorna Diagnóstico Local + Razonamiento IA"]
```

### 7.2 Estructura de Directorios

```text
final faber/
├── DOCUMENTACION.md               # Documentación académica y técnica completa
├── README.md                      # Guía rápida del repositorio
├── package.json                   # Manifiesto del proyecto Node.js (ESM)
├── .env.example                   # Plantilla de variables de entorno
├── public/                        # Interfaz Web interactiva con motor 3D
│   ├── index.html
│   ├── styles.css
│   ├── scene3d.js                 # Motor gráfico 3D en HTML5 Canvas (sin dependencias)
│   └── app.js
├── src/
│   ├── server.js                  # Servidor HTTP y API REST (/api/health, /api/skills, /api/run)
│   ├── cli.js                     # Interfaz de línea de comandos
│   ├── ai/
│   │   └── engine.js              # Orquestador híbrido (Local + Gemini API)
│   └── skills/
│       ├── code-analyzer/
│       │   ├── SKILL.md           # Especificación declarativa de la Skill 1
│       │   └── skill.js           # Implementación de análisis de complejidad
│       ├── sql-architect/
│       │   ├── SKILL.md           # Especificación declarativa de la Skill 2
│       │   └── skill.js           # Implementación de auditoría SQL y Mermaid ER
│       └── test-engineer/
│           ├── SKILL.md           # Especificación declarativa de la Skill 3
│           └── skill.js           # Implementación de generación de pruebas
└── tests/
    └── skills.test.js             # Suite de pruebas unitarias y de integración HTTP
```

---

## 8. Descripción Detallada de las 3 Skills de IA

### 8.1 Skill 1: Analizador de Complejidad y Código (`code-analyzer`)
- **Archivo:** [`src/skills/code-analyzer/skill.js`](file:///c:/Users/usuario/Documents/final%20faber/src/skills/code-analyzer/skill.js)
- **Asignaturas afines:** Algoritmos y Estructuras de Datos, Programación Orientada a Objetos, Compiladores.
- **Funcionamiento interno:**
  1. Detecta el lenguaje (JavaScript/C-like o Python por sintaxis/indentación).
  2. Rastrea la profundidad máxima de bucles (`for`, `while`, `do`) mediante pila de llaves o indentación.
  3. Identifica recursión directa y patrones de división binaria (`>> 1`, `/= 2`, `// 2`) u ordenamiento (`.sort()`).
  4. Estima complejidad temporal y espacial Big-O.
  5. Calcula la complejidad ciclomática de McCabe (`1 + decisiones`).
  6. Reporta *code smells* (uso de `var`, `==`, `.includes()` dentro de bucles, bucles cuadráticos, `console.log`).
  7. Si se activa el modo LLM, inyecta estas métricas en un *prompt* de profesor experto para generar la versión refactorizada óptima.

### 8.2 Skill 2: Arquitecto de Bases de Datos y SQL (`sql-architect`)
- **Archivo:** [`src/skills/sql-architect/skill.js`](file:///c:/Users/usuario/Documents/final%20faber/src/skills/sql-architect/skill.js)
- **Asignaturas afines:** Bases de Datos I y II, Modelado de Información, Ingeniería Web.
- **Funcionamiento interno:**
  1. Clasifica automáticamente si la entrada es código SQL/DDL o una descripción en lenguaje natural.
  2. En modo DDL/SQL, extrae tablas, columnas, tipos de dato, `PRIMARY KEY` y `FOREIGN KEY`.
  3. Audita riesgos críticos (`DELETE`/`UPDATE` sin `WHERE`, `JOIN` sin `ON`/`USING`), rendimiento (`SELECT *`, ausencia de índices en claves foráneas) y oportunidades de normalización 3FN.
  4. Genera automáticamente un diagrama Entidad-Relación en formato **Mermaid `erDiagram`**.
  5. En modo lenguaje natural, propone un esquema relacional normalizado inicial listo para PostgreSQL/MySQL.

### 8.3 Skill 3: Generador de Pruebas Unitarias y Casos Borde (`test-engineer`)
- **Archivo:** [`src/skills/test-engineer/skill.js`](file:///c:/Users/usuario/Documents/final%20faber/src/skills/test-engineer/skill.js)
- **Asignaturas afines:** Ingeniería de Software, Aseguramiento de Calidad (QA), Desarrollo Ágil / TDD.
- **Funcionamiento interno:**
  1. Extrae firmas de funciones declaradas, funciones flecha en JavaScript o definiciones `def` en Python.
  2. Analiza el cuerpo del código y nombres de parámetros para inferir casos borde: arreglos vacíos, longitudes desiguales, división por cero, valores nulos (`null`/`undefined`/`None`), fronteras numéricas y excepciones lanzadas (`throw`/`raise`).
  3. Construye una matriz estructurada de casos (Nominal, Límite, Error, Excepción).
  4. Genera automáticamente una suite de pruebas ejecutable con **`node:test`** (`node:assert/strict`) o **`pytest`**.

---

## 9. Implementación Técnica

- **Runtime:** Node.js v24 (Módulos ES `type: "module"`).
- **Cero dependencias externas:** Toda la aplicación (servidor HTTP, parser `.env`, API cliente `fetch` para Gemini, frontend HTML/CSS/JS y pruebas `node:test`) utiliza exclusivamente APIs estándar de Node.js y estándares web, eliminando problemas de vulnerabilidades o fallos de instalación de paquetes.
- **API REST expuesta por `src/server.js`:**
  - `GET /api/health`: Estado del servidor y detección de variable `GEMINI_API_KEY`.
  - `GET /api/skills`: Catálogo de las 3 skills con metadatos y ejemplos precargados.
  - `POST /api/run`: Recibe `{ skillId, input, apiKey?, model? }` y devuelve `{ skillId, skillName, mode, elapsedMs, metrics, mermaid, findings, markdown, aiWarning }`.
- **Interfaz Web Profesional con Movimiento 3D (`public/scene3d.js` + `public/styles.css`):**
  - Motor gráfico 3D nativo en HTML5 `<canvas>` que proyecta en perspectiva un poliedro geodésico orbital rotando en los tres ejes (`Rx`, `Ry`, `Rz`), anillos orbitales y una red de nodos tridimensionales con *parallax* controlado por el puntero del usuario.
  - Tarjetas de selección de *skills* con inclinación 3D en perspectiva (`rotateX`/`rotateY` y `translateZ`), reflejo radial dinámico e iconografía vectorial SVG sobria (sin emoticones).
  - Editor con numeración de líneas sincronizada, atajo `Ctrl + Enter`, selector de vista (*Vista* / *Markdown*), tarjetas KPI de métricas y exportación directa del reporte en archivo `.md`.
- **Seguridad básica implementada:** Control de *path traversal* en el servidor de archivos estáticos, límite de tamaño de cuerpo JSON (1 MB) y escape HTML en el renderizador Markdown del cliente para prevenir XSS.

---

## 10. Manual de Instalación y Uso

### 10.1 Requisitos Previos
- **Node.js 20 o superior** (verificado en Node.js v24.21.0).
- Navegador web moderno (Chrome, Edge, Firefox) para la interfaz gráfica.
- *(Opcional)* Clave de API de Google Gemini si se desea habilitar el Modo Híbrido Generativo.

### 10.2 Ejecución en Modo Web
1. Abrir una terminal en la carpeta del proyecto:
   ```powershell
   cd "c:\Users\usuario\Documents\final faber"
   ```
2. *(Opcional)* Copiar `.env.example` a `.env` y colocar `GEMINI_API_KEY=tu_clave`.
3. Iniciar el servidor:
   ```powershell
   npm start
   ```
4. Abrir en el navegador `http://localhost:3000`.
5. Seleccionar cualquiera de las 3 skills, usar **"Cargar Ejemplo"** o pegar código propio, y presionar **"Ejecutar Skill de IA"**.

### 10.3 Ejecución mediante CLI
Listar las skills disponibles:
```powershell
node src/cli.js --list
```
Ejecutar una skill sobre un fragmento directo o un archivo:
```powershell
node src/cli.js --skill code-analyzer --input "for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) {} }"
node src/cli.js --skill sql-architect --file consulta.sql
node src/cli.js --skill test-engineer --file src/skills/code-analyzer/skill.js
```

---

## 11. Pruebas y Validación

El proyecto cuenta con una suite automatizada en [`tests/skills.test.js`](file:///c:/Users/usuario/Documents/final%20faber/tests/skills.test.js) ejecutada mediante `npm test` (`node --test`), la cual valida:
1. Registro y metadatos exactos de las 3 skills (`code-analyzer`, `sql-architect`, `test-engineer`).
2. Estimación correcta de complejidad $O(n^2)$, detección de `.includes()` en bucle y `var` en `code-analyzer`.
3. Detección de `SELECT *`, `DELETE` sin `WHERE`, generación de diagrama Mermaid `erDiagram` y diseño desde lenguaje natural en `sql-architect`.
4. Extracción de funciones, identificación de casos borde y generación de pruebas `node:test` / `pytest` en `test-engineer`.
5. Manejo de errores ante entradas vacías o skills inexistentes.
6. Pruebas de integración sobre los endpoints HTTP `/api/health`, `/api/skills` y `/api/run` levantando el servidor real en un puerto efímero.

---

## 12. Conclusiones y Trabajo Futuro

### Conclusiones
- La modularización de una herramienta de IA en **3 skills especializadas** permite abordar de manera ordenada y pedagógica los tres cuellos de botella más frecuentes en Ingeniería Informática: eficiencia algorítmica, diseño relacional de datos y aseguramiento de calidad mediante pruebas.
- El enfoque **Híbrido (Análisis Estático Local + LLM Opcional)** resuelve la dependencia crítica de conectividad y costos de API, garantizando respuestas consistentes, rápidas (< 5 ms en modo local) y verificables.

### Trabajo Futuro
- Incorporar un parser AST completo (por ejemplo, Tree-sitter) para análisis profundo en C++, Java, Go y Rust.
- Añadir renderizado visual en vivo de los diagramas Mermaid dentro de la interfaz web.
- Exportar reportes de auditoría directamente a archivos PDF o Markdown descargables.
- Agregar una cuarta skill orientada a **Arquitectura Cloud / Contenedores (Docker & CI/CD)** manteniendo la misma interfaz modular.

---

## 13. Referencias Bibliográficas
1. McCabe, T. J. (1976). *A Complexity Measure*. IEEE Transactions on Software Engineering, SE-2(4), 308–320.
2. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press.
3. Silberschatz, A., Korth, H. F., & Sudarshan, S. (2019). *Database System Concepts* (7th ed.). McGraw-Hill.
4. Sommerville, I. (2015). *Software Engineering* (10th ed.). Pearson.
5. Node.js Foundation. *Node.js v24 Test Runner & HTTP Documentation*. https://nodejs.org/docs/latest/api/
6. Google AI for Developers. *Gemini API — Text Generation Reference*. https://ai.google.dev/


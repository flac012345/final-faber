# InfoMentor AI

Herramienta modular con IA enfocada a la carrera de **Ingeniería Informática**, construida con **3 Skills especializadas**:

1. **`code-analyzer`** — Analizador de Complejidad (Big-O), Complejidad Ciclomática y *Code Smells*.
2. **`sql-architect`** — Arquitecto de Bases de Datos, Auditoría SQL y Diagramas ER en Mermaid.
3. **`test-engineer`** — Generador de Pruebas Unitarias (`node:test` / `pytest`) y Matriz de Casos Borde.

Funciona **100 % offline** mediante su motor estático/heurístico local y soporta **Modo Híbrido** opcional con Google Gemini API (`GEMINI_API_KEY`).

## Inicio Rápido

```powershell
# Ejecutar servidor web (http://localhost:3000)
npm start

# Ejecutar pruebas automatizadas
npm test

# Usar desde CLI
node src/cli.js --list
node src/cli.js --skill code-analyzer --input "for (let i=0;i<n;i++){for(let j=0;j<n;j++){}}"
```

Consulta la documentación completa en [DOCUMENTACION.md](./DOCUMENTACION.md).


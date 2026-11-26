/**
 * Interfaz de Línea de Comandos (CLI) de InfoMentor AI
 * Uso:
 *   node src/cli.js --list
 *   node src/cli.js --skill code-analyzer --file ruta/al/archivo.js
 *   node src/cli.js --skill sql-architect --input "SELECT * FROM usuarios;"
 */

import fs from 'node:fs/promises';
import { executeSkill, listSkills } from './ai/engine.js';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--list' || token === '-l') {
      args.list = true;
    } else if ((token === '--skill' || token === '-s') && argv[i + 1]) {
      args.skill = argv[++i];
    } else if ((token === '--file' || token === '-f') && argv[i + 1]) {
      args.file = argv[++i];
    } else if ((token === '--input' || token === '-i') && argv[i + 1]) {
      args.input = argv[++i];
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    }
  }
  return args;
}

function printHelp() {
  console.log(`
InfoMentor AI - CLI para Ingeniería Informática
================================================
Opciones:
  --list, -l                 Lista las 3 skills disponibles
  --skill, -s <id>           ID de la skill (code-analyzer | sql-architect | test-engineer)
  --file, -f <ruta>          Archivo de código o SQL a analizar
  --input, -i <texto>        Entrada directa entre comillas
  --help, -h                 Muestra esta ayuda

Ejemplos:
  node src/cli.js --list
  node src/cli.js -s code-analyzer -i "for(let i=0;i<n;i++){for(let j=0;j<n;j++){}}"
  node src/cli.js -s sql-architect -i "SELECT * FROM estudiantes;"
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || (!args.list && !args.skill)) {
    printHelp();
    process.exit(0);
  }

  if (args.list) {
    console.log('\nSkills registradas en InfoMentor AI:\n');
    for (const s of listSkills()) {
      console.log(`- ${s.id} (${s.category}): ${s.description}`);
    }
    console.log('');
    process.exit(0);
  }

  let input = args.input || '';
  if (args.file) {
    input = await fs.readFile(args.file, 'utf8');
  }

  if (!input.trim()) {
    console.error('Error: Debes proporcionar --input o --file.');
    process.exit(1);
  }

  const result = await executeSkill({
    skillId: args.skill,
    input
  });

  console.log(`\n[${result.skillName}] | Modo: ${result.mode} | ${result.elapsedMs} ms\n`);
  console.log(result.markdown);
  if (result.aiWarning) {
    console.warn(`\nAviso: ${result.aiWarning}`);
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});


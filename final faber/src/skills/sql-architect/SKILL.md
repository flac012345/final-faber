---
name: sql-architect
description: Analiza consultas SQL y requisitos de datos para auditar buenas prácticas, verificar normalización (1FN-3FN), optimizar consultas y generar diagramas ER en Mermaid.
---

# Skill 2: Arquitecto de Bases de Datos y SQL (`sql-architect`)

## Propósito
Asistir en asignaturas de **Bases de Datos Relacionales**, **Modelado de Datos** y **Sistemas de Gestión de Bases de Datos (SGBD)**.

## Capacidades
1. **Auditoría de Consultas SQL**: Detecta `SELECT *`, operaciones `UPDATE`/`DELETE` sin cláusula `WHERE`, `JOIN` sin condición `ON` y subconsultas mejorables.
2. **Evaluación de Esquemas DDL (`CREATE TABLE`)**: Verifica claves primarias (`PRIMARY KEY`), claves foráneas (`FOREIGN KEY`), restricciones `NOT NULL` y sugiere índices.
3. **Generación de Modelo Entidad-Relación (Mermaid `erDiagram`)**: Extrae tablas, columnas y relaciones para visualizar el esquema automáticamente.
4. **Asistente de Normalización y Diseño**: Si recibe una descripción en lenguaje natural, propone tablas normalizadas hasta 3FN con su script DDL.


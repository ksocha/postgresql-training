// Course structure: modules and the order of their sections.
// Each slug is a folder in content/sections/<slug>/ containing intro.md and section.ts.

export interface ModuleSpec {
  title: string
  description: string
  sections: string[]
}

export const MODULES: ModuleSpec[] = [
  {
    title: 'Start here',
    description: 'How this course works.',
    sections: ['course-guide'],
  },
  {
    title: 'Module 1 — Querying basics',
    description: 'Read data from a single table: choose columns, filter, sort and transform values.',
    sections: [
      'what-is-postgres',
      'select-basics',
      'where-filtering',
      'patterns-and-null',
      'sorting-limiting',
      'data-types',
      'functions-case',
      'project-catalog-search',
    ],
  },
  {
    title: 'Module 2 — Summarising and combining data',
    description: 'Aggregate rows into totals and combine tables with joins.',
    sections: ['aggregates', 'group-by-having', 'inner-joins', 'outer-joins', 'project-sales-report'],
  },
  {
    title: 'Module 3 — Advanced querying',
    description: 'Queries inside queries, set operations and common table expressions.',
    sections: ['subqueries', 'set-operations', 'ctes', 'project-customer-insights'],
  },
  {
    title: 'Module 4 — Building and changing data',
    description: 'Create tables with constraints, change data safely, design schemas and control who can access them.',
    sections: [
      'creating-tables',
      'constraints',
      'insert',
      'update-delete',
      'upsert',
      'transactions',
      'schema-design',
      'roles-schemas',
      'project-library-system',
    ],
  },
  {
    title: 'Module 5 — Performance and abstraction',
    description: 'Views, indexes and reading query plans.',
    sections: ['views', 'indexes', 'explain', 'project-speed-up'],
  },
  {
    title: 'Module 6 — Modern PostgreSQL features',
    description: 'Window functions, JSONB and arrays, functions and triggers.',
    sections: ['window-functions', 'jsonb-arrays', 'functions-triggers', 'project-dashboard'],
  },
  {
    title: 'Appendix',
    description: 'Taking it further outside the browser.',
    sections: ['local-setup'],
  },
]

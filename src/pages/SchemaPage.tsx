import { SchemaExplorer } from '../components/Schema'

export function SchemaPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">The bookstore database</h1>
      <p className="mt-3 mb-8 max-w-3xl text-[17px] leading-7 text-zinc-500 dark:text-zinc-400">
        Most exercises use this sample database of an online bookstore: books with their authors and genres, customers and their orders, the employees who handle
        them, and book reviews.
      </p>
      <SchemaExplorer />
    </div>
  )
}

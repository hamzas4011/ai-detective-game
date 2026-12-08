import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-4">This trail has gone cold.</p>
      <Link to="/" className="mt-4 inline-block text-amber-300 underline">Back to all cases</Link>
    </main>
  )
}

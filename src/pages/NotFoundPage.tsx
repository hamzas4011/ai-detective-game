import { Link } from 'react-router'
import { PageHeading } from '../components/PageHeading'

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <PageHeading>Page not found</PageHeading>
      <p className="mt-4">This trail has gone cold.</p>
      <Link to="/" className="mt-4 inline-block text-amber-300 underline">Back to all cases</Link>
    </main>
  )
}

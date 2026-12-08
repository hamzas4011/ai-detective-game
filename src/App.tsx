import { Route, Routes } from 'react-router'
import { HomePage } from './pages/HomePage'
import { CaseLayout } from './pages/CaseLayout'
import { CasePage } from './pages/CasePage'
import { NotFoundPage } from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/case/:id" element={<CaseLayout />}>
        <Route index element={<CasePage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

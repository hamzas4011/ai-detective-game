import { Route, Routes } from 'react-router'
import { HomePage } from './pages/HomePage'
import { CasePage } from './pages/CasePage'
import { NotFoundPage } from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/case/:id" element={<CasePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

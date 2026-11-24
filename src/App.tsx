import { useState } from 'react'
import { LandingPage } from './pages/LandingPage'
import { FormPage } from './pages/FormPage'

type Page = 'landing' | 'form'

export default function App() {
  const [page, setPage] = useState<Page>('landing')

  if (page === 'form') {
    return <FormPage onBack={() => setPage('landing')} />
  }

  return <LandingPage onDaftar={() => setPage('form')} />
}

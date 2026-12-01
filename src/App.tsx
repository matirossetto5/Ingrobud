import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LoginPage } from '@/routes/LoginPage'
import { DashboardPage } from '@/routes/DashboardPage'
import { ClientesPage } from '@/routes/ClientesPage'
import { ClienteDetailPage } from '@/routes/ClienteDetailPage'
import { PresupuestosPage } from '@/routes/PresupuestosPage'
import { PresupuestoFormPage } from '@/routes/PresupuestoFormPage'
import { PresupuestoDetailPage } from '@/routes/PresupuestoDetailPage'
import { PresupuestoRevisionPage } from '@/routes/PresupuestoRevisionPage'
import { CobrosPage } from '@/routes/CobrosPage'
import { ConfiguracionPage } from '@/routes/ConfiguracionPage'
import { IndicesPage } from '@/routes/IndicesPage'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { PwaUpdatePrompt } from '@/components/PwaUpdatePrompt'

function App() {
  return (
    <BrowserRouter>
      <PwaUpdatePrompt />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/clientes/:id" element={<ClienteDetailPage />} />
          <Route path="/presupuestos" element={<PresupuestosPage />} />
          <Route path="/presupuestos/nuevo" element={<PresupuestoFormPage />} />
          <Route path="/presupuestos/:id" element={<PresupuestoDetailPage />} />
          <Route path="/presupuestos/:id/editar" element={<PresupuestoFormPage />} />
          <Route path="/presupuestos/:id/revisiones/:revision" element={<PresupuestoRevisionPage />} />
          <Route path="/cobros" element={<CobrosPage />} />
          <Route path="/indices" element={<IndicesPage />} />
          <Route path="/configuracion" element={<ConfiguracionPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App

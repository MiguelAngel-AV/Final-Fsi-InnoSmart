import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/shared/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsPage } from './pages/ClientsPage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PipelinePage } from './pages/PipelinePage';
import { VisitsPage } from './pages/VisitsPage';
import { ContractsPage } from './pages/ContractsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { ToastProvider } from './components/shared/Toast';

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/clientes" element={<ClientsPage />} />
            <Route path="/propiedades" element={<PropertiesPage />} />
            <Route path="/pipeline" element={<PipelinePage />} />
            <Route path="/visitas" element={<VisitsPage />} />
            <Route path="/contratos" element={<ContractsPage />} />
            <Route path="/reportes" element={<ReportsPage />} />
            <Route path="/chatbot" element={<ChatbotPage />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;


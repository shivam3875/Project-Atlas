import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import AppLayout from "./components/layout/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import DocsExplorerPage from "./pages/DocsExplorerPage";
import GraphPage from "./pages/GraphPage";
import ApiExplorerPage from "./pages/ApiExplorerPage";
import ComponentExplorerPage from "./pages/ComponentExplorerPage";
import GenerationProgressPage from "./pages/GenerationProgressPage";
import CoveragePage from "./pages/CoveragePage";



function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing — project selector */}
        <Route path="/" element={<LandingPage />} />

        {/* Project routes */}
        <Route path="/project/:projectId" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="docs" element={<DocsExplorerPage />} />
          <Route path="architecture" element={<GraphPage />} />
          <Route path="api" element={<ApiExplorerPage />} />
          <Route path="components" element={<ComponentExplorerPage />} />
          <Route path="generation" element={<GenerationProgressPage />} />
          <Route path="coverage" element={<CoveragePage />} />
          <Route path="*" element={<Navigate to="" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
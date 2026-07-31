import { Routes, Route, Navigate } from "react-router-dom";
import { ProjectsPage }    from "./pages/ProjectsPage";
import { Shell }           from "./components/layout/Shell";
import { DashboardPage }   from "./pages/DashboardPage";
import { ArchitecturePage }from "./pages/ArchitecturePage";
import { FeaturesPage }    from "./pages/FeaturesPage";
import { ApiExplorerPage } from "./pages/ApiExplorerPage";
import { DatabasePage }    from "./pages/DatabasePage";
import { GraphPage }       from "./pages/GraphPage";
import { SearchPage }      from "./pages/SearchPage";
import { AIAssistantPage } from "./pages/AIAssistantPage";
import { ImpactPage }      from "./pages/ImpactPage";
import { DocsPage }        from "./pages/DocsPage";
import { VersionsPage }    from "./pages/VersionsPage";
import { SettingsPage }    from "./pages/SettingsPage";

export const AppRouter = () => (
  <Routes>
    <Route path="/" element={<ProjectsPage />} />
    <Route path="/project/:id" element={<Shell />}>
      <Route index                element={<DashboardPage />} />
      <Route path="architecture"  element={<ArchitecturePage />} />
      <Route path="features"      element={<FeaturesPage />} />
      <Route path="api"           element={<ApiExplorerPage />} />
      <Route path="database"      element={<DatabasePage />} />
      <Route path="graph"         element={<GraphPage />} />
      <Route path="search"        element={<SearchPage />} />
      <Route path="ai"            element={<AIAssistantPage />} />
      <Route path="impact"        element={<ImpactPage />} />
      <Route path="docs"          element={<DocsPage />} />
      <Route path="versions"      element={<VersionsPage />} />
      <Route path="settings"      element={<SettingsPage />} />
      <Route path="*"             element={<Navigate to="" replace />} />
    </Route>
  </Routes>
);
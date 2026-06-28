import { Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import { NAV_ITEMS } from "../../router/routes";
import { useProjectId } from "../../hooks/useProjectId";
import api from "../../services/projectApi";

const AppLayout = () => {
  const projectId = useProjectId();
  const navigate = useNavigate();
  const [projectName, setProjectName] = useState("Loading...");

  useEffect(() => {
    api.get(`/project/${projectId}/dashboard`)
      .then((res) => setProjectName(res.data.project.name))
      .catch(() => setProjectName("Unknown project"));
  }, [projectId]);

  return (
    <div style={{ display: "flex", background: "#181825", minHeight: "100vh" }}>
      <Sidebar
        projectName={projectName}
        projectId={projectId}
        navItems={NAV_ITEMS}
        onBack={() => navigate("/")}
      />
      <div style={{ marginLeft: 220, flex: 1, overflow: "hidden", minHeight: "100vh" }}>
        <Outlet />
      </div>
    </div>
  );
};

export default AppLayout;
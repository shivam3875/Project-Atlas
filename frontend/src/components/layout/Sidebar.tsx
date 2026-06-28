
import {
  BookOpen,
  Box,
  FileText,
  Folder,
  GitBranch,
  Map,
  Waypoints,
  Zap,
} from "lucide-react";




import { NavLink, useLocation } from "react-router-dom";
import type { NavItem } from "../../types/navigation";

interface SidebarProps {
  projectName: string;
  projectId: string;
  navItems: NavItem[];
  onBack: () => void;
}

const STATUS_COLOR = {
  Dashboard: <Folder className="size-4" />,
  Coverage: <FileText className="size-4" />,
  Documentation: <BookOpen className="size-4" />,
  Routes: <Map className="size-4" />,
  Components: <Box className="size-4" />,
  Architecture: <GitBranch className="size-4" />,
  Generation: <Zap className="size-4" />,
};



const Sidebar = ({ projectName, projectId, navItems, onBack }: SidebarProps) => {
  const location = useLocation();

  return (

    

    <div className=" bg-neutral-950"
     style={{
      width: 220,
      minWidth: 220,
      borderRight: "1px solid #313244",
      display: "flex",
      flexDirection: "column",
      height: "100vh",
      position: "fixed",
      left: 0,
      top: 0,
      zIndex: 100,
    }}>

      {/* Logo */}
      <div  style={{
        padding: "16px 16px 12px",
        borderBottom: "1px solid #313244",
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 10,
        }}>
          <div className="text-white" style={{
            width: 32,
            height: 32,
            background: "transparent",
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            flexShrink: 0,
          }}>
            <Waypoints />
          </div>
          <div>
            <div className="text-white text-neutral-50" style={{
              fontSize: 13,
              fontWeight: 700,
            }}>
              DocGen AI
            </div>
            <div className="text-white/70 text-neutral-50" style={{fontSize: 10 }}>
              Documentation Platform
            </div>
          </div>
        </div>

        {/* Back button */}
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 8px",
            borderRadius: 6,
            border: "1px solid #313244",
            cursor: "pointer",
            marginBottom: 8,
            transition: "border-color 0.15s",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.borderColor = "#ffffff")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.borderColor = "#313244")
          }
        >
          <span style={{ color: "#6c7086", fontSize: 12 }}>←</span>
          <span className="text-neutral-50" style={{ fontSize: 11,}}>
            All Projects
          </span>
        </div>

        {/* Current project */}
        <div className="bg-transparent" style={{
          border: "1px solid #313244",
          borderRadius: 6,
          padding: "5px 10px",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}>
          <div style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#46ab31",
            flexShrink: 0,
          }} />
          <span className="text-neutral-50" style={{
            fontSize: 11,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}>
            {projectName}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>

        {navItems.map((item) => {
          const fullPath = `/project/${projectId}${item.path === "/" ? "" : item.path}`;
          const isActive =
            item.path === "/"
              ? location.pathname === `/project/${projectId}`
              : location.pathname.startsWith(fullPath);

          return (
            <NavLink
              key={item.path}
              to={fullPath}
              style={{ textDecoration: "none" }}
            >
              <div className={`${isActive ? "bg-white/15 text-white" : "text-white/70 bg-transparent"}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 10px",
                borderRadius: 8,
                marginBottom: 2,
                cursor: "pointer",
                transition: "all 0.15s",
              }}>
                <span style={{ fontSize: 16, flexShrink: 0 }}>{STATUS_COLOR[item.label as keyof typeof STATUS_COLOR]}</span>
                <div style={{ overflow: "hidden" }}>
                  <div
                  style={{
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 400,
                  }}>
                    {item.label}
                  </div>
                </div>
                {isActive && (
                  <div style={{
                    marginLeft: "auto",
                    width: 4,
                    height: 4,
                    borderRadius: "50%",
                    background: "#ffffff",
                    flexShrink: 0,
                  }} />
                )}
              </div>
            </NavLink>
          );
        })}
      </nav>

      <div className="text-white/70" style={{
        padding: "12px 16px",
        borderTop: "1px solid #313244",
        // color: "#6c7086",
        fontSize: 10,
        fontFamily: "monospace",
      }}>
        <div>DocGen AI v1.0</div>
        <div style={{ marginTop: 2, color: "#45475a", fontSize: 9 }}>
          {projectId.slice(0, 12)}...
        </div>
      </div>
    </div>

  );
};

export default Sidebar;
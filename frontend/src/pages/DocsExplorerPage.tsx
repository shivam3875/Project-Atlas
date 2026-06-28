import { useState } from "react";
import { useDocumentationTree } from "../hooks/useDocumentationTree";
import { getDocContent } from "../services/projectApi";
import DocTreeNode from "../components/docs/DocTreeNode";
import DocViewer from "../components/docs/DocViewer";
import type { DocTreeNode as DocTreeNodeType } from "../types/docs";
import type { DocContent } from "../types/docs";
import { useProjectId } from "../hooks/useProjectId";


const DocsExplorerPage = () => {
  const projectId = useProjectId();
  const { tree, loading: treeLoading } = useDocumentationTree(projectId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [docContent, setDocContent] = useState<DocContent | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  const handleSelect = async (node: DocTreeNodeType) => {
    if (!node.hasDoc) return;
    setSelectedId(node.id);
    setDocLoading(true);
    setDocContent(null);

    try {
      const content = await getDocContent(projectId, node.id, node.type);
      setDocContent(content);
    } catch {
      setDocContent(null);
    } finally {
      setDocLoading(false);
    }
  };

  return (
    <div style={{
      display: "flex",
      height: "100vh",
      background: "#fff",
      overflow: "hidden",
    }}>
      {/* Left panel — doc tree */}
      <div  style={{
        width: 280,
        background: "#fff",
        borderRight: "1px solid #e4e4e7",
        overflowY: "auto",
        flexShrink: 0,
      }}>
        <div style={{
          padding: "16px 12px 8px",
          color: "#0a0a0a",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1,
        }}>
          DOCUMENTATION
        </div>

        {treeLoading && (
          <div style={{ color: "#0a0a0a", padding: "12px 16px", fontSize: 13 }}>
            Loading...
          </div>
        )}

        {tree && (
          <>
            {/* Repository-level docs */}
            <div style={{
              padding: "8px 12px 4px",
              color: "#0a0a0a",
              fontSize: 11,
            }}>
              REPOSITORY
            </div>
            {tree.repository.map((node) => (
              <DocTreeNode
                key={node.id}
                node={node}
                level={0}
                selectedId={selectedId}
                onSelect={handleSelect}
              />
            ))}

            {/* Subsystems → files → functions */}
            <div style={{
              padding: "12px 12px 4px",
              color: "#6c7086",
              fontSize: 11,
            }}>
              SUBSYSTEMS
            </div>
            {tree.subsystems.map((node) => (
              <DocTreeNode
                key={node.id}
                node={node}
                level={0}
                selectedId={selectedId}
                onSelect={handleSelect}
              />
            ))}
          </>
        )}
      </div>

      {/* Right panel — doc content */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        <DocViewer content={docContent} loading={docLoading} />
      </div>
    </div>
  );
};

export default DocsExplorerPage;
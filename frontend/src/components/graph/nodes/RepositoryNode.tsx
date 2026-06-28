import BaseNode from "./BaseNode";
import { 
  Database, 
} from "lucide-react";


const RepositoryNode = ({ data }: { data: { label: string; type: string } }) => (
  <BaseNode data={data} icon={Database} />
);

export default RepositoryNode;
import BaseNode from "./BaseNode";
import { 
  Settings, 
} from "lucide-react";


const ServiceNode = ({ data }: { data: { label: string; type: string } }) => (
  <BaseNode data={data} icon={Settings} />
);

export default ServiceNode;
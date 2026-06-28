import BaseNode from "./BaseNode";
import { 
  Waypoints, 
} from "lucide-react";


const RouteNode = ({ data }: { data: { label: string; type: string } }) => (
  <BaseNode data={data} icon={Waypoints} />
);

export default RouteNode;
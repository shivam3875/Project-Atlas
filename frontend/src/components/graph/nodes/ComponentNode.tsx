import BaseNode from "./BaseNode";
import { 
  Puzzle, 

} from "lucide-react";


const ComponentNode = ({ data }: { data: { label: string; type: string } }) => (
  <BaseNode data={data} icon={Puzzle} />
);


export default ComponentNode;
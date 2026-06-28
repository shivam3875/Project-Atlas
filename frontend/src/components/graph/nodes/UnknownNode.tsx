import BaseNode from "./BaseNode";
import { 
  FileQuestion 
} from "lucide-react";


export const UnknownNode = ({ data }: { data: { label: string; type: string } }) => (
  <BaseNode data={data} icon={FileQuestion} />
);


export default UnknownNode;
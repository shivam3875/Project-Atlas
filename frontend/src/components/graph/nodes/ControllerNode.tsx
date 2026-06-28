import BaseNode from "./BaseNode";
import { 

  Gamepad2, 

} from "lucide-react";


const ControllerNode = ({ data }: { data: { label: string; type: string } }) => (
  <BaseNode data={data} icon={Gamepad2} />
);


export default ControllerNode;
import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import { CodeArrangeLab } from "../../features/interactions/code-arrange-lab";
export default function Page(){return <CodeArrangeLab activities={validateCodeArrangeActivities()}/>;}

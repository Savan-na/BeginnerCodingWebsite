import { validateM1Bundle } from "../../../content/m1-bundle";
import { MicroInspector } from "../../../features/interactions/micro-inspector";
export default function Page() {
  return <main className="learning-page"><h1>Authored micro-interaction inspection</h1><p>Content verification harness. This is not a learning session or a record of mastery.</p><MicroInspector items={validateM1Bundle().micros} /></main>;
}

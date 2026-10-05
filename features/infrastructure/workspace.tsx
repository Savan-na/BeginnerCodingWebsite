import { CodeWorkspace } from "../code-editor/code-workspace";

export function InfrastructureWorkspace() {
  return <CodeWorkspace initialSource={'message = "Python is ready"\nprint(message)\n'} />;
}

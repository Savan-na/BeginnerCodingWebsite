import { InfrastructureWorkspace } from "../../../features/infrastructure/workspace";
export default function Page() {
  return <main>
    <header className="mb-8">
      <p className="eyebrow">Infrastructure preview · Phase 1</p>
      <h1>Python workspace</h1>
      <p className="intro">Edit a message, run real Python, and inspect its output. This preview verifies the editor and runtime before the learning flow is added.</p>
    </header>
    <section aria-label="Source orientation" className="orientation mb-6">
      <p><strong>Input</strong><span>A message stored in a variable.</span></p>
      <p><strong>Action</strong><span>Change the message inside the quotation marks.</span></p>
      <p><strong>Output</strong><span>Run the program to print your message.</span></p>
    </section>
    <InfrastructureWorkspace />
  </main>;
}

/** One visual language for directional interface controls. Labels belong on the parent control. */
export function Chevron({ direction }: { direction: "left" | "right" | "up" | "down" }) {
  const paths = {
    left: "M15 5 8 12l7 7",
    right: "m9 5 7 7-7 7",
    up: "m5 15 7-7 7 7",
    down: "m5 9 7 7 7-7",
  };
  return <svg className="chevron-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none">
    <path d={paths[direction]} stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

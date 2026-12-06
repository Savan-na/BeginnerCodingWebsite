import { openItems, OPEN_ITEMS_AS_OF } from "../../lib/presentation/open-items";

/** The bottom of the homepage: what is not finished yet (decision 0016). Plain text, no progress figures. */
export function OpenItems() {
  return <section className="open-items" aria-labelledby="open-items-title" data-testid="open-items" data-home-reveal="shown">
    <h2 id="open-items-title">Not finished yet</h2>
    <p className="open-items-sub">This site is a demo of version 0.1. These parts are still to do (as of {OPEN_ITEMS_AS_OF}).</p>
    <ul>
      {openItems.map((item) => <li key={item.id} data-item={item.id}>
        <span className="open-items-when" data-timing={item.timing === "Next phase" ? "next" : "later"}>{item.timing}</span>
        <h3>{item.title}</h3>
        <p>{item.detail}</p>
      </li>)}
    </ul>
  </section>;
}

import { Arrow, track } from "./Shared";

export function JellyLink({ nav = false }: { nav?: boolean }) {
  return (
    <a
      className={"jelly-link " + (nav ? "nav-jelly" : "hero-jelly")}
      href="#early-access"
      onClick={() => {
        if (!nav) track("hero_cta_click");
      }}
    >
      <span className={"btn " + (nav ? "nav-btn" : "primary")}>
        <span>Join early access</span>
        {!nav && <Arrow />}
      </span>
    </a>
  );
}

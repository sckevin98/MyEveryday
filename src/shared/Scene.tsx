const MOTES = 9;

/** Background picture with a barely noticeable drift and a few floating lights. */
export function Scene() {
  return (
    <div className="scene" aria-hidden>
      <div className="scene-picture" />
      <div className="scene-veil" />
      {Array.from({ length: MOTES }, (_, i) => <span key={i} className="mote" />)}
    </div>
  );
}

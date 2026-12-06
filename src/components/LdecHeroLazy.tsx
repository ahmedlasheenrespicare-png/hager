import LdecHero from "./LdecHero";

/* ============================================================
   Fullscreen LDEC viewer, loaded eagerly and mounted on demand.

   A dynamic `import()` here made the single-file build emit a separate
   chunk plus `import.meta.url` (fragile once the bundle is inlined into
   index.html). The viewer component is tiny — the heavyweight 3D scene is
   booted once by the dashboard card, not here — so it can be static.

   Kept as its own module so a host can swap in a real code-split loader
   later without touching App.tsx.
   ============================================================ */

export default LdecHero;

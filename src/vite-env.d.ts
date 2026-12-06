/// <reference types="vite/client" />

// Raw text imports (the packed LDEC 3D scene is imported as ?raw)
declare module "*?raw" {
  const src: string;
  export default src;
}

import restart from "vite-plugin-restart";
import glsl from "vite-plugin-glsl";

// Get repository name from environment or use default
// Repository name is 'fb-room' (not the folder name 'demo')
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1] || "fb-room";
const base = process.env.NODE_ENV === "production" ? `/${repoName}/` : "./";

export default {
  root: "src/",
  publicDir: "../static/",
  base: base,
  server: {
    host: true, // Open to local network and display URL
    open: !("SANDBOX_URL" in process.env || "CODESANDBOX_HOST" in process.env), // Open if it's not a CodeSandbox
  },
  build: {
    outDir: "../dist", // Output in the dist/ folder
    emptyOutDir: true, // Empty the folder first
    sourcemap: true, // Add sourcemap
  },
  plugins: [
    restart({ restart: ["../static/**"] }), // Restart server on static file change
    glsl(), // Handle shader files
  ],
};

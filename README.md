# Neon Vector Arena (WebGL2)

This project is a small WebGL2 playground that renders a glowing **neon arena** with:

- A circular arena boundary with soft glow
- A pulsing neon grid background
- A controllable player orb
- Orbiting enemy orbs
- A simple particle field
- Tonemapping, vignette, and subtle flicker for a polished look

All visuals are generated procedurally in a single fragment shader. No textures or art assets are used.

## Getting Started

### Prerequisites

- A modern web browser with **WebGL2** support (Chrome, Firefox, Edge, etc.).
- (Recommended) A simple static file server for local development.

### Running Locally

1. Download and extract this repository (or the ZIP).
2. Open a terminal in the project folder.
3. Start a simple HTTP server. For example, using Python:

   ```bash
   # Python 3
   python -m http.server 8000
   ```

4. Open your browser and navigate to:

   ```
   http://localhost:8000
   ```

You should see the neon arena rendering full-screen. If you resize the window, the canvas will automatically adjust.

### Controls

- **W / A / S / D** or **Arrow Keys** – Move the player orb around the arena.
- The player is constrained to stay within the circular arena.

## Project Structure

- `index.html`  
  Minimal HTML file that creates a full-screen `<canvas>` and loads `main.js`.

- `main.js`  
  - Sets up WebGL2 and the render loop.  
  - Uses a fullscreen triangle and renders everything in a single fragment shader.  
  - Handles window resize and high-DPI scaling.  
  - Implements keyboard input and simple player motion.  
  - Contains the neon arena fragment shader (inline GLSL).

## Technical Notes

- Rendering is done using a fullscreen triangle and `gl_VertexID`, so no vertex buffers are needed.
- All effects (grid, arena ring, player/enemies, particles, vignette, tonemapping) are computed in the fragment shader.
- Blending is set to additive (`gl.blendFunc(gl.ONE, gl.ONE)`) to achieve a bright neon look.
- Coordinates are normalized based on the smaller canvas dimension to keep the arena circular regardless of aspect ratio.

## Deploying to GitHub Pages

1. Create a new GitHub repository and push these files (`index.html`, `main.js`, `README.md`).
2. In your repository settings, enable **GitHub Pages**, using the `main` branch and root folder.
3. After a short delay, your game will be available at a GitHub Pages URL, for example:

   ```
   https://<your-username>.github.io/<repository-name>/
   ```

## Next Steps / Ideas

Here are some ideas for extending the project:

- Add shooting and projectiles.
- Implement basic enemy AI and collision detection.
- Add a score system and wave-based spawning.
- Introduce different arena shapes using signed distance fields (SDF).
- Split shaders into separate `.glsl` files and add a small build pipeline.

This project is intended as a clean, minimal starting point for experimenting with **procedural visuals** and **neon-style effects** in WebGL2.

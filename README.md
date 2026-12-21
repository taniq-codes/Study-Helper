# DC Generator Study Helpers

Two interactive study tools for DC generators:

- `dc_generator.html` — a four-pole DC generator test bench with an interactive Three.js model.
- `DC Generator Anatomy.html` — a five-module guided course covering anatomy, windings, EMF, armature reaction, characteristics, and performance. It includes practice questions, a searchable glossary, and browser-local progress.

The pages are static and need no build step. The 3D models load Three.js 0.188.0 from jsDelivr, so an internet connection is required for 3D; the existing SVG drawings remain available if WebGL cannot start.

To preview locally, serve this folder over HTTP rather than opening the files directly (ES modules are restricted on `file:` URLs):

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`. A current browser with WebGL enabled is needed for the 3D scenes.

Course progress and reading position are stored only in the learner's browser; no account or backend is required.

## Test the electrical model

The pure calculation layer has focused tests using Node's built-in test runner (no packages to install):

```powershell
npm test
```

## Push to GitHub

Create an empty repository on GitHub, then run these commands from this folder, replacing the URL with your repository URL:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/dc-generator-study-helpers.git
git push -u origin main
```

## Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Keep the framework preset as **Other**. There is no build command; leave the output directory at its default.
3. Deploy. Vercel serves `index.html` at `/` and both study tools as static pages.

You can also deploy from this folder with the Vercel CLI after installing and signing in:

```powershell
vercel
```

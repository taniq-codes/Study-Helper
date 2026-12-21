# DC Generator Study Helpers

Two self-contained interactive study tools for DC generators:

- `dc_generator.html` — a four-pole DC generator test bench.
- `DC Generator Anatomy.html` — a five-module guided course covering anatomy, windings, EMF, armature reaction, characteristics, and performance. It includes practice questions, a searchable glossary, and browser-local progress.

Open `index.html` in a browser to use the tools locally. The pages use plain HTML, CSS, and JavaScript and need no build step or dependencies.

Course progress and reading position are stored only in the learner's browser; no account or backend is required.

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

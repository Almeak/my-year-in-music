# My Year in Music 2026

## Run locally

```bash
npm install
npm run dev -- --open
```

## Media behavior

- Artist images are looked up by exact artist name through Deezer. If no exact match is returned, the designed placeholder remains instead of showing an unrelated artist.
- Album and song artwork are looked up by exact title **and** artist through the iTunes Search API. Loose first-result fallbacks are intentionally disabled to prevent incorrect covers (including the Bad Bunny / BAILE INoLVIDABLE / XG THE CORE mix-ups).
- Song previews are intentionally disabled for now because the previous preview lookup could return the wrong recording. Song pop-ups provide a Spotify search link for the exact song and artist instead.
- Artist and album Spotify embeds are shown only when the data includes a Spotify URI.
- The vinyl record (including its rings and notes) rotates slowly around its actual SVG center; the tonearm stays stationary. Notes are kept on the upper arc and follow the circular tangent, while curved category labels remain on the lower arc.

External artwork lookups require an internet connection. If an exact match is not available, the app uses its designed placeholder rather than a potentially incorrect image.


## GitHub Pages deployment

1. Push the contents of this project to the `main` branch of a GitHub repository.
2. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. The included workflow builds the SvelteKit site and deploys it automatically after each push to `main`.
4. The workflow derives the correct base path from the repository name, so project repositories (not only `username.github.io`) work too.

For local development: `npm install` then `npm run dev`.

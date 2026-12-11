# Plinko Legion: playtest

Password-protected playtest build, served with GitHub Pages from this branch.
The game files are in `payload.bin`, encrypted (AES-256-GCM, key from the password with PBKDF2-SHA256).
Built by `web/tools/build-pass.cjs` in the private game repository.

`manifest.webmanifest` and `icons/` let a phone add the site to its home screen.
The icon is a pixel drawing made for this page; it contains nothing from the game's asset packs.

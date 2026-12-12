# ALTF4 GitHub-Only Online Updates — V1

This project uses GitHub as the only online update source for both the ALTF4 Panel and ALTF4 Loader.

## What it does

- Panel: browser-based release publisher using GitHub's REST API.
- Loader: AndLua+ Lua 5.3 update-check starter.
- `updates/manifest.json`: public version manifest.
- `updates/releases/`: release metadata and downloadable packages.

## Important limitations

GitHub-only distribution is suitable for public updates. It does not provide secure user accounts, private licensing, or server-side authorization by itself.

The Panel asks for a GitHub fine-grained Personal Access Token at runtime. Use a token restricted to **one repository** with **Contents: Read and write** permission. Do not paste a token into source code, commit it, save it in browser storage, or share it. Revoke it in GitHub settings when finished. For a production multi-admin panel, use a server-side GitHub App rather than a browser token.

The loader downloads public files only. A client-side SHA-256 check detects accidental corruption or mismatches, but because the manifest and files are both hosted in the same public repository, this is not a trusted signature against a malicious repository change. For stronger authenticity, sign releases offline and verify signatures using a pinned public key in the Loader.

## 1. Create a GitHub repository

Create a repository, for example `ALTF4-Updates`. For public update distribution, set it to **Public**.

Upload the contents of this project to the repository root. Keep the `updates/manifest.json` path unchanged.

## 2. Configure the Panel

Open `panel/index.html` in a browser. For GitHub API calls, use a modern browser and HTTPS/local static server.

Enter:
- GitHub owner (your username or organization)
- Repository name
- Fine-grained token with access to only this repository and `Contents: Read and write`

The token stays in page memory only and is cleared when the page is refreshed. The Panel writes release files and the manifest to the repository using GitHub's Contents API.

## 3. Release flow

Panel publishing creates:
- `updates/releases/<app>-<version>.json` — release metadata
- `updates/packages/<app>-<version>.zip` — package uploaded by the administrator
- `updates/manifest.json` — latest Panel and Loader versions and hashes

For the first release, the manifest is already initialized with version `1.0.0` placeholders. Publish real packages from the Panel.

## 4. Loader configuration

Edit `loader/config.lua` and set `MANIFEST_URL` to the raw URL of your repository's `updates/manifest.json`, for example:

`https://raw.githubusercontent.com/OWNER/REPO/main/updates/manifest.json`

Implement `http_get()` in `loader/transport.lua` using the HTTP API supported by your AndLua+ build. This is intentionally an adapter stub because AndLua+ networking APIs vary by build.

## 5. What is not automatic yet

The Loader starter checks the manifest and reports whether a newer version exists. Applying a full APK update is platform-dependent and requires Android's package installer/user confirmation. This starter does not silently install APKs or bypass Android's install confirmation.

The Panel package publisher accepts ZIP files. Use a ZIP containing the files you intend to distribute. Keep release packages free of secrets and private credentials.

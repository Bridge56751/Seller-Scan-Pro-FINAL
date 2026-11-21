# External dependency installation

EAS runs `eas-build-pre-install` before installing dependencies. The hook translates
workspace-only package tarball URLs to npm's public registry, preserving exact
versions and integrity hashes. It does not change the workspace registry or bypass
security checks during workspace installation.

For a fresh Mac clone, run this before `npm ci`:

```sh
node scripts/prepare-external-install.cjs
npm ci
```

The URL transformation is regression-tested. An actual EAS/Xcode build still needs
to be run; an iOS JavaScript export is not a native build or an App Store submission.

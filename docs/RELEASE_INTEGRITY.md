# Release Integrity

For each stable release:

1. Record the exact source commit.
2. Create a source archive and SHA-256 checksum.
3. Sign the release tag where practical.
4. Record the commit deployed to GitHub Pages.
5. Verify checksums locally with `sha256sum -c`.
6. Review GitHub Actions workflows and pin third-party actions to immutable commit SHAs before a security-sensitive stable release.

A checksum distributed with the artifact does not independently prove authenticity. Obtain the expected digest through a separately trusted channel. Users can inspect the source and run it locally using a static server.

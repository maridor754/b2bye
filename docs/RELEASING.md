# Releasing

1. Bump `version` in `package.json`, commit, merge to `main`.
2. Tag and push: `git tag v0.2.0 && git push origin v0.2.0`.
3. `release.yml` tests, builds Chrome / Firefox / Edge packages plus a sources zip, writes
   `SHA256SUMS.txt`, creates a build provenance attestation and a GitHub Release with all files.

## Optional: store publishing (all free)

Store jobs run in the `stores` environment (add required reviewers there to approve each upload)
and only when switched on with a repository **variable**.

| Store                                   | Variables                                                                                                                  | Secrets                            | Where to get them                                                         |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------- |
| Firefox Add-ons (listed)                | `PUBLISH_FIREFOX=true`, `FIREFOX_EXTENSION_ID` (`b2bye@maridor754.github.io`)                                              | `AMO_JWT_ISSUER`, `AMO_JWT_SECRET` | <https://addons.mozilla.org/developers/addon/api/key/>                    |
| Firefox signed XPI on GitHub (unlisted) | `SIGN_FIREFOX_XPI=true`, `SELF_HOSTED_GECKO_ID` (must differ from the listed ID, e.g. `b2bye-direct@maridor754.github.io`) | same AMO keys                      | same                                                                      |
| Microsoft Edge Add-ons                  | `PUBLISH_EDGE=true`, `EDGE_PRODUCT_ID`                                                                                     | `EDGE_CLIENT_ID`, `EDGE_API_KEY`   | Partner Center → Publish API (the first version must be uploaded by hand) |

The first Firefox listing is easiest to create by hand on AMO with the zip from a release; after
that CI submits updates. Chrome Web Store needs a paid developer account, so it is not wired up.

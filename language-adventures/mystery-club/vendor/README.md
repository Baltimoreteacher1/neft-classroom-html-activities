# InkJS browser runtime

This directory contains the unmodified browser UMD build `inkjs-2.4.0.js` from
the official `inkjs@2.4.0` npm package. Upstream source: [y-lohse/inkjs](https://github.com/y-lohse/inkjs),
inspected at commit `fdc440a2c5a69c1fdb1e7d9765490a06d4cd092b`.

InkJS is MIT licensed; see [INKJS-LICENSE.md](INKJS-LICENSE.md). The runtime has
no runtime dependencies. The bundled copy is loaded only when a learner opens
the Ink-authored wax-evidence scene. Compiled story JSON is authored locally
under `../ink/`; no learner data leaves the browser.

## Reproduction

The story was compiled with the matching compiler from `inkjs@2.4.0`:

```sh
npx --yes --package=inkjs@2.4.0 inkjs-compiler \
  -o language-adventures/mystery-club/ink/lantern-wax-revision.json \
  language-adventures/mystery-club/ink/lantern-wax-revision.ink
```

The route ships only the browser runtime, compiled story, and upstream MIT
notice; it does not ship the InkJS compiler.

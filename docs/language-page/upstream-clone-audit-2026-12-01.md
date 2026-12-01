# Upstream clone and source inspection — 2026-12-01

All requested targets are present as isolated depth-1, blob-filtered, no-checkout clones in the sibling `upstream-reference/` workspace, outside the production repository. The exact local clone paths and clone timestamps are in that workspace’s `clone-manifest.json`. This audit checks current clone HEADs, root trees, package metadata, README entry points and root license-file locations. It does not install or execute upstream code.

| Repository | Clone HEAD | Inventory match | README | Root license | Package metadata |
| --- | --- | --- | --- | --- | --- |
| [tunapanda/h5p-standalone](https://github.com/tunapanda/h5p-standalone) | `b5ac7dd885c0` | yes | README.md | LICENSE | h5p-standalone 0.0.0-semantically-released (MIT) |
| [h5p/h5p-php-library](https://github.com/h5p/h5p-php-library) | `9ddc44afc5eb` | yes | README.txt | LICENSE.txt | no root package.json |
| [GrapesJS/grapesjs](https://github.com/GrapesJS/grapesjs) | `b2c8cadfd87d` | yes | README.md | LICENSE | @grapesjs/monorepo 0.0.0 (license field absent) |
| [SurveyJS/survey-library](https://github.com/SurveyJS/survey-library) | `828a6242b31a` | yes | README.md | LICENSE | survey-library 1.12.17 (license field absent) |
| [bpampuch/pdfmake](https://github.com/bpampuch/pdfmake) | `1b206fcd5ccc` | yes | README.md | LICENSE | pdfmake 0.3.15 (MIT) |
| [dolanmiu/docx](https://github.com/dolanmiu/docx) | `8fed97ef529a` | yes | README.md | LICENSE | docx 9.16.2 (MIT) |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | `4a12effe9a77` | yes | README.md | LICENSE | excalidraw-monorepo  (license field absent) |
| [mozilla/pdf.js](https://github.com/mozilla/pdf.js) | `857d643f4683` | yes | README.md | LICENSE | pdf.js  (Apache-2.0) |
| [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | `9f35cd630ec6` | yes | README.md | LICENSE | @huggingface/transformers-monorepo 0.0.1 (Apache-2.0) |
| [openai/whisper](https://github.com/openai/whisper) | `86098128c0b4` | yes | README.md | LICENSE | no root package.json |
| [hexgrad/kokoro](https://github.com/hexgrad/kokoro) | `dfb907a02bba` | yes | README.md | LICENSE | no root package.json |
| [readium/web](https://github.com/readium/web) | `737f11ce689a` | yes | README.md | LICENSE | no root package.json |
| [johnfactotum/foliate-js](https://github.com/johnfactotum/foliate-js) | `78914aef4466` | yes | README.md | LICENSE | foliate-js 0.0.0 (MIT) |
| [y-lohse/inkjs](https://github.com/y-lohse/inkjs) | `fdc440a2c5a6` | yes | README.md | LICENSE.md | inkjs 2.4.0 (MIT) |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | `02d8931b626d` | yes | README.md | LICENSE.md | phaser 4.2.1 (MIT) |
| [motion-canvas/motion-canvas](https://github.com/motion-canvas/motion-canvas) | `7b91435c301d` | yes | README.md | LICENSE | motion-canvas  (license field absent) |
| [phetsims/area-builder](https://github.com/phetsims/area-builder) | `3fd04f43fe0b` | yes | README.md | not at root | no root package.json |
| [phetsims/area-model-algebra](https://github.com/phetsims/area-model-algebra) | `e5d7a5d36070` | yes | README.md | not at root | no root package.json |
| [apache/echarts](https://github.com/apache/echarts) | `34f4d927eafe` | yes | README.md | LICENSE | echarts 6.1.0 (Apache-2.0) |
| [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | `32d9bd503128` | yes | README.md | LICENSE | axe-core 4.14.1 (MPL-2.0) |

## Source entry points

| Repository | README title | Root tree sample |
| --- | --- | --- |
| tunapanda/h5p-standalone | H5P Standalone Player 3.x [![CircleCI](https://circleci.com/gh/tunapanda/h5p-standalone.svg?style=sv | .eslintrc.json, .github, .gitignore, .npmignore, .releaserc.json, LICENSE, README.md, cypress.config.js, cypress.json, cypress, package.json, src, test, tsconfig.json, vendor, webpack.common.js |
| h5p/h5p-php-library | This folder contains the general H5P library. The files within this folder are not specific to any f | .gitignore, .travis.yml, LICENSE.txt, README.txt, composer.json, doc, embed.php, fonts, h5p-default-storage.class.php, h5p-development.class.php, h5p-event-base.class.php, h5p-file-storage.interface.php, h5p-metadata.class.php, h5p.classes.php, images, js |
| GrapesJS/grapesjs | ./packages/core/README.md | .eslintrc.js, .github, .gitignore, .prettierignore, .prettierrc, CODE_OF_CONDUCT.md, CONTRIBUTING.md, LICENSE, README.md, docs, package.json, packages, pnpm-lock.yaml, pnpm-workspace.yaml, scripts |
| SurveyJS/survey-library | <div align="center"> | .eslintignore, .eslintrc.js, .github, .gitignore, .husky, .vscode, AGENTS.md, CHANGELOG.md, CLAUDE.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, LICENSE, README.md, accessibilityTests, azure-pipelines, build-scripts |
| bpampuch/pdfmake | pdfmake [![Node.js CI][githubactions_img]][githubactions_url] [![GitHub][github_img]][github_url] [! | .editorconfig, .github, .gitignore, .npmignore, .typos.toml, AGENTS.md, CHANGELOG.md, LICENSE, README.md, babel.config.json, build-examples.js, build-standard-fonts.js, build-vfs.js, dev-playground, eslint.config.mjs, examples |
| dolanmiu/docx | <p align="center"> | .agents, .claude, .cspell.json, .editorconfig, .gitattributes, .github, .gitignore, .npmignore, .npmrc, .nvmrc, .prettierignore, .prettierrc.yml, .vscode, CLAUDE.md, LICENSE, README.md |
| excalidraw/excalidraw | <p align="center"> | .codesandbox, .dockerignore, .editorconfig, .env.development, .env.production, .env.test, .eslintignore, .eslintrc.json, .gitattributes, .github, .gitignore, .husky, .lintstagedrc.js, .npmrc, .prettierignore, .watchmanconfig |
| mozilla/pdf.js | PDF.js [![CI](https://github.com/mozilla/pdf.js/actions/workflows/ci.yml/badge.svg?query=branch%3Ama | .editorconfig, .git-blame-ignore-revs, .gitattributes, .github, .gitignore, .mailmap, .mcp.json, .prettierignore, .prettierrc, .puppeteerrc.json, .stylelintignore, .stylelintrc, .svglintrc.js, AGENTS.md, AUTHORS, CODE_OF_CONDUCT.md |
| huggingface/transformers.js | <p align="center"> | .ai, .gitattributes, .github, .gitignore, .prettierignore, AGENTS.md, CLAUDE.md, CONTRIBUTING.md, LICENSE, README.md, package.json, packages, pnpm-lock.yaml, pnpm-workspace.yaml, scripts, tsconfig.json |
| openai/whisper | Whisper | .flake8, .gitattributes, .github, .gitignore, .pre-commit-config.yaml, CHANGELOG.md, LICENSE, MANIFEST.in, README.md, approach.png, data, language-breakdown.svg, model-card.md, notebooks, pyproject.toml, requirements.txt |
| hexgrad/kokoro | kokoro | .github, .gitignore, LICENSE, README.md, demo, examples, kokoro.js, kokoro, pyproject.toml, tests, uv.lock |
| readium/web | 🌐 Readium Web | LICENSE, README.md, _layouts |
| johnfactotum/foliate-js | foliate-js | .gitattributes, .github, .gitignore, LICENSE, README.md, comic-book.js, dict.js, epub.js, epubcfi.js, eslint.config.js, fb2.js, fixed-layout.js, footnotes.js, mobi.js, opds.js, overlayer.js |
| y-lohse/inkjs | ![inkjs](media/inkjs.png) | .babelrc, .codecov.yml, .eslintrc.js, .gitattributes, .github, .gitignore, .npmignore, .prettierrc.json, AUTHORS.md, CONTRIBUTING.md, LICENSE.md, README.md, docs, ink.d.mts, ink.d.ts, jest.config.javascript.js |
| phaserjs/phaser | Phaser - HTML5 Game Framework | .editorconfig, .eslintignore, .eslintrc.json, .gitattributes, .github, .gitignore, .npmignore, .nvmrc, .travis.yml, CHANGELOG.md, CITATION.cff, LICENSE.md, README.md, changelog, config, dist |
| motion-canvas/motion-canvas | <br/> | .eslintrc.json, .github, .gitignore, .husky, .npmrc, .prettierignore, .prettierrc, CHANGELOG.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, FUNDING.yml, LICENSE, README.md, SECURITY.md, commitlint.config.js, lerna.json |
| phetsims/area-builder | ⚠️ This Repository Is No Longer Maintained | README.md, doc |
| phetsims/area-model-algebra | ⚠️ This Repository Is No Longer Maintained | README.md, doc |
| apache/echarts | Apache ECharts | .asf.yaml, .editorconfig, .eslintignore, .eslintrc-common-production.yaml, .eslintrc-common.yaml, .gitattributes, .github, .gitignore, .headerignore, .husky, .jshintrc-dist, .lgtm.yml, .npmignore, .vscode, AGENTS.md, CONTRIBUTING.md |
| dequelabs/axe-core | axe-core | .babelrc, .editorconfig, .gitattributes, .github, .gitignore, .husky, .jsdoc.json, .npmrc, .nvmrc, .prettierignore, .prettierrc.json, .vscode, AGENTS.md, CHANGELOG.md, CLAUDE.md, CONTRIBUTING.md |

## Limits

- The clones are reference material only. No upstream package has been installed by this audit.
- Root license files do not cover embedded content packs, models, weights, voices, plug-ins, fonts, examples or media unless the upstream expressly says they are included.
- This clone audit does not replace per-version security/advisory review, a full transitive SBOM, build-artifact reachability, commercial redistribution review, or legal review.
- The existing technology disposition and integration decisions remain in `oss-integration-registry-2026-11-30.md`; features added by current work must update that registry only after their installed artifact and tests are verified.

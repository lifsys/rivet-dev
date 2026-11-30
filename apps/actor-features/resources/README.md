# TypeSafe authoring resource

This directory bundles the unmodified TypeSafe authoring skill and its MIT license as SDK data. `getTypeSafeSkill()` loads and verifies it for an actor that generates or reviews Jev integrations. It does not install a personal skill or modify the generated Rivet skills component.

`skill-source.json` pins the source revision and SHA-256. Updating the snapshot requires fetching the exact upstream source and license, updating the manifest, and running the package tests. There is no runtime network refresh.

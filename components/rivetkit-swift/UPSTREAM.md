# Upstream

This directory was imported from the Rivet repository on 2026-11-30.

- Origin: https://github.com/rivet-dev/rivetkit-swift.git
- Branch: swift-sdk
- Commit: 21eaa37db51b45a2ca46304ff57466e16839dde3
- Short: 21eaa37
- Commit time: 2026-01-26T13:06:25Z
- Import: shallow copy of that branch. The component `.git` directory was not imported, so this monorepo has a single history.

Do not push this directory back to rivet-dev/rivetkit-swift as its own repository. Changes land in lifsys/rivet-dev.

The orchestrator import also contains `components/rivet/rivetkit-swift` at rivet commit `a9bcdb1`. That tree is not this commit. `ActorConnection.swift` is longer in the orchestrator copy. This directory is the Swift Package Manager mirror, including `Tests`. Use this directory for the package layout. Use the orchestrator copy when the change must match the Rivet checkout in this monorepo.

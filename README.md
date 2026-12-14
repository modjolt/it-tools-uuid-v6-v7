# IT Tools: UUID v6 and v7

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official ModJolt mod.** Not endorsed by the IT Tools project.

**Not a Mac install.** It has not been checked on Linux yet: the vite build ran out of JavaScript heap in the 8 GB Debian 13 VM (lab limit).

![UUID generator with v7 selected](images/v7-selected.png)

The [IT Tools](https://github.com/CorentinTh/it-tools) UUID generator gains **v6** and **v7** (RFC 9562), next to NIL, v1, v3, v4 and v5, in release **v2024.10.22-7ca5933**.

## Install

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** On Linux, paste. It has not been checked there yet. On a Mac, this does not produce a running app.

```text
Give me CorentinTh/it-tools with this exact mod: https://github.com/modjolt/it-tools-uuid-v6-v7/tree/a9c4d6e353bd3a5d09e4fcf291a205ac0ed37595/uuid-v6-v7 and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the it-tools version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `a9c4d6e353bd3a5d09e4fcf291a205ac0ed37595`.

## What it does and does not do

V7 starts with the current Unix time in milliseconds; v6 is the v1 timestamp reordered so it sorts. Values from one batch keep their creation order, even within the same millisecond. NIL, v1, v3, v4 and v5 are unchanged (checked against the stock release). No new dependency, no v8. Verified on v2024.10.22-7ca5933 only. It changes your own local copy of IT Tools, not it-tools.tech. It answers [it-tools#1654](https://github.com/CorentinTh/it-tools/issues/1654); the upstream path is [it-tools#1869](https://github.com/CorentinTh/it-tools/pull/1869).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Not supported. | Not recorded. Not run in the Mac Linux VM either. |
| Linux | The app can run on Linux. | Not recorded. The vite build ran out of JavaScript heap in the 8 GB Debian 13 VM (lab limit). |

Checked with Node.js 22. pnpm: on macOS use pnpm 10 or 11 (pnpm 12 cannot install isolated). Builds the app before its checks.

## Licence

Independent mod, not endorsed by the IT Tools project. The code change is a modification of IT Tools and is licensed GPL-3.0 like IT Tools ([UPSTREAM-LICENSE](uuid-v6-v7/UPSTREAM-LICENSE)); this repository's own checks and docs are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->

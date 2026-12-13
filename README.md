# IT Tools: UUID v6 and v7

> **Official ModJolt catalog mod.**

The [IT Tools](https://github.com/CorentinTh/it-tools) UUID generator gains **v6** and **v7** (RFC 9562), next to NIL, v1, v3, v4 and v5, in release **v2024.10.22-7ca5933**.

![UUID generator with v7 selected](images/v7-selected.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.2, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.2 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Not yet verified | Tried by the maintainers, not verified yet: the vite build ran out of JavaScript heap in the 8 GB Debian 13 VM (lab limit). |

Build notes: Node.js 22. pnpm: on macOS use pnpm 10 or 11 (pnpm 12 cannot install isolated). Builds the app before its checks.

For Linux: paste this into Claude Code on a Linux machine. This mod is not yet verified on Linux; browser checks of someone else's mods are verified there only in the maintainers' virtual machines, never on real hardware. On a Mac it stops after your approval (see above).

```text
Give me CorentinTh/it-tools with this exact mod: https://github.com/modjolt/it-tools-uuid-v6-v7/tree/a9c4d6e353bd3a5d09e4fcf291a205ac0ed37595/uuid-v6-v7 and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.2 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 09773da947a08d640c4d4aff7e0b2ada770cc4765cc15750557ea306b13207db. Use a fresh copy of the IT Tools version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `a9c4d6e353bd3a5d09e4fcf291a205ac0ed37595`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** v7 starts with the current Unix time in milliseconds; v6 is the v1 timestamp reordered so it sorts. Values from one batch keep their creation order, even within the same millisecond. NIL, v1, v3, v4 and v5 are unchanged (checked against the stock release). No new dependency, no v8. Verified on v2024.10.22-7ca5933 only. It changes your own local copy of IT Tools, not it-tools.tech. It answers [it-tools#1654](https://github.com/CorentinTh/it-tools/issues/1654); the upstream path is [it-tools#1869](https://github.com/CorentinTh/it-tools/pull/1869).

**[What it changes, its checks and evidence →](uuid-v6-v7/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/it-tools-uuid-v6-v7%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the IT Tools project. The code change is a modification of IT Tools and is licensed GPL-3.0 like IT Tools ([UPSTREAM-LICENSE](uuid-v6-v7/UPSTREAM-LICENSE)); this repository's own checks and docs are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of IT Tools, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*

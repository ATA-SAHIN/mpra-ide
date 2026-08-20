# Kale OS — IDE fork (MPRA-IDE)

Local agentic IDE. **Kale OS** is the product name (late-stage, not production). **MPRA-IDE** is the MITS-AIS major paper this grew from.

![Kale OS](kale-os.png)

**Paper:** [Ontario Tech Scholaris](https://ontariotechu.scholaris.ca/items/d357a2fb-3a12-4f14-8e62-c7f4d4d8ea9f) · **Supervisor:** Professor Miguel Vargas Martin

This repository is a **Code-OSS** fork (not Microsoft Visual Studio Code). It is the editor host. **`git clone` here does not start Kale OS** — engine, Comms, Columbus, and Librarian are private.

## What the paper shipped

CODE, ITSEC, RESEARCH (model + RAG + tools + Memory Bank). Manual pick, 83% auto-routing, sequential collaboration. Only ITSEC QLoRA (Security+ / CEH). ActionProxy default-denies paths, commands, outbound network.

Author-designed domain tasks: **+11–19 points** vs the base 7B; collaboration **+17% completeness**.

## What Kale OS is now

Named agents under RA: Coder, Sentinel (from ITSEC), Columbus, Librarian.

**Stack (this fork):** TypeScript, Electron, Code-OSS, Rust fabric (UDS / SharedArrayBuffer / mmap) in the private monorepo.

## Related public forks

- [ordinarius-extension](https://github.com/ATA-SAHIN/ordinarius-extension) — Continue.dev fork (expert UI)
- [ordinarius-lab](https://github.com/ATA-SAHIN/ordinarius-lab) — Open WebUI fork (pipeline lab)

## License

MIT via Code-OSS. See `LICENSE.txt`. Upstream: [microsoft/vscode](https://github.com/microsoft/vscode).

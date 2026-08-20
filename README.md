# Kale OS

Local agentic IDE. Product name: **Kale OS**. Not production yet; the current build is the late-stage system.

This repository is the Code-OSS (Visual Studio Code open source) fork at the core of that product. It is not Microsoft Visual Studio Code.

**Lineage:** Kale OS is MPRA-IDE after the MITS-AIS major paper. The submitted capstone met the paper requirements. This tree is that system with later development applied.

**Paper (MPRA-IDE):** [Ontario Tech Scholaris](https://ontariotechu.scholaris.ca/items/d357a2fb-3a12-4f14-8e62-c7f4d4d8ea9f)  
**Supervisor:** Professor Miguel Vargas Martin

![Kale OS](kale-os.png)

This repository is the IDE fork, not the full runtime. `git clone` here will not start Kale OS (Ordinarius Engine, Comms, Columbus, and Librarian are private).

## Capstone (MPRA-IDE)

CODE, ITSEC, and RESEARCH experts (model, RAG, tools, Memory Bank) with manual selection, 83% automatic routing, and sequential collaboration. Only ITSEC was fine-tuned (QLoRA on Security+ and CEH material). ActionProxy default-denies paths, commands, and outbound network.

On author-designed domain tasks: **+11–19 points** vs the base 7B model; multi-expert collaboration **+17% completeness**.

## Product (Kale OS)

Named agents under RA: Coder, Sentinel (from ITSEC), Columbus, Librarian.

## Related repos

- [ordinarius-extension](https://github.com/ATA-SAHIN/ordinarius-extension) — Continue.dev fork (expert UI)
- [ordinarius-lab](https://github.com/ATA-SAHIN/ordinarius-lab) — expert pipeline lab

## License / upstream

Fork of [microsoft/vscode](https://github.com/microsoft/vscode) (Code-OSS), MIT. See `LICENSE.txt`.

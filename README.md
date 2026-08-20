# MPRA-IDE

AI-native multi-expert integrated development environment. Master’s major paper, MITS-AIS (AI in Security), Ontario Tech University.

**Supervisor:** Professor Miguel Vargas Martin  
**Paper (Ontario Tech Scholaris):** https://ontariotechu.scholaris.ca/items/d357a2fb-3a12-4f14-8e62-c7f4d4d8ea9f

This repository is a **Code-OSS (Visual Studio Code open source) fork** with a zero-copy fabric for the Multi-Persona Research Assistant. It is not Microsoft Visual Studio Code.

The capstone snapshot met the MITS-AIS major-paper requirements. This tree is that system with the later development applied.

## Capstone (submitted system)

CODE, ITSEC, and RESEARCH experts (model, RAG, tools, Memory Bank) with manual selection, 83% automatic routing, and sequential collaboration. Only ITSEC was fine-tuned (QLoRA on Security+ and CEH material). ActionProxy default-denies paths, commands, and outbound network.

On author-designed domain tasks: **+11–19 points** vs the base 7B model; multi-expert collaboration **+17% completeness**.

## Current system

The same product, continued after submission. Experts are named agents under RA: Coder, Sentinel (from ITSEC), Columbus, Librarian. Internally this build is also called Kale OS.

## Related repos

- [ordinarius-extension](https://github.com/ATA-SAHIN/ordinarius-extension) — Continue.dev fork (expert UI)
- [ordinarius-lab](https://github.com/ATA-SAHIN/ordinarius-lab) — expert pipeline lab

## License / upstream

Fork of [microsoft/vscode](https://github.com/microsoft/vscode) (Code-OSS), MIT. See `LICENSE.txt`.

# Documentation index

For an agent arriving on another computer, read these in order:

1. [../AGENTS.md](../AGENTS.md): repository instructions and invariants.
2. [HANDOFF.md](HANDOFF.md): present state, accepted decisions and where to resume.
3. [DEVELOPMENT.md](DEVELOPMENT.md): environment, commands and verification.
4. [ARCHITECTURE.md](ARCHITECTURE.md): module responsibilities and write paths.
5. [DATA_MODEL.md](DATA_MODEL.md) and [API.md](API.md): data and command contracts.

For a fresh non-demo workspace, use [WORK_LAPTOP_SETUP.md](WORK_LAPTOP_SETUP.md). For eventual hosted deployment, use [AWS_HOSTING_PLAN.md](AWS_HOSTING_PLAN.md); it is a plan, not deployed infrastructure.

Additional references:

- [OPERATIONS.md](OPERATIONS.md): private backup, transfer, restore and visibility changes.
- [USER_GUIDE.md](USER_GUIDE.md): canvas interactions and planning rehearsal.
- [DECISIONS.md](DECISIONS.md): choices that supersede older designs.
- [Toadmap_Parser_Agent_Handoff.md](Toadmap_Parser_Agent_Handoff.md): portable parser instructions, exact field catalog, JSON Schema and synthetic package examples. The general import receiver described there is **proposed**.
- [Master specification](../Toadmap_Master_Design_and_Implementation_Spec_v0.3.md): design history with amendments. Current decisions override contradictory earlier passages.
- [Historical review](../CONFORMANCE_REVIEW_2026-11-24.md): findings at that date; many gaps have since been closed.
- [Archived original design](archive/Toadmap_spec_before_independent_needs.md): historical only, particularly its shared-Need placement model.

The source, tests and current documents are shipped together. Local backups and visual review artifacts are intentionally not shipped through git.

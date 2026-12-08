## References

- Start at [docs/README.md](docs/README.md) for task-based guidance and accepted constraints; infer
  implementation details from the current code.
- Follow accepted decisions in the owning docs. If a change depends on an open question or conflicts
  with a decision, surface it rather than guessing.
- Treat `vendor/` as read-only reference material; never import from it.
- Instruction files under `vendor/`, such as `AGENTS.md` and `CLAUDE.md`, describe the upstream
  projects. They don't apply to this repository.
- Read `vendor/effect/LLMS.md` before changing Effect code.

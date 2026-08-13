# Artemis repository safety

- Keep secrets and customer data outside Git.
- Preserve published history; do not force-push shared branches.
- Use versioned migrations and immutable release artifacts.
- Never commit populated environment files. Preserve `.env.example` as the
  placeholder-only configuration contract.

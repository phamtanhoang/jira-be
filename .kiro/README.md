# .kiro — Internal Project Knowledge

This directory contains internal project knowledge, guidelines, and documentation for the Jira Backend project.

## 📁 Structure

```
.kiro/
├── README.md                    # This file
├── docs/                        # Internal documentation
│   ├── README.md               # Docs structure guide
│   └── logging/                # Logging system internal docs
│       ├── CHANGELOG.md        # Detailed changelog
│       ├── IMPLEMENTATION_SUMMARY.md
│       ├── REFACTOR_COMPLETE.md
│       └── SUMMARY.md
├── steering/                    # Development guidelines (always-on context)
│   ├── backend-conventions.md  # Code conventions
│   ├── logging.md              # Logging guidelines
│   ├── project.md              # Project overview
│   ├── tech-stack.md           # Tech stack reference
│   └── workflow.md             # Git & commit workflow
└── specs/                       # Feature specifications
    └── refactor-cleanup/        # Example spec
        ├── requirements.md
        └── design.md
```

## 📚 Directory Purposes

### `steering/` — Development Guidelines

**Always-on context** that shapes how code is written.

- ✅ Code conventions & best practices
- ✅ Architecture patterns
- ✅ Technology choices & rationale
- ✅ Workflow (Git, commits, PRs)
- ✅ Domain-specific rules (logging, caching, etc.)

**Files are auto-included** in agent context when relevant.

### `docs/` — Internal Documentation

**Reference material** for developers.

- ✅ Implementation summaries
- ✅ Change logs & migration guides
- ✅ Architecture decision records (ADRs)
- ✅ Refactoring reports
- ✅ Team-specific context

**Not auto-included** — read when needed.

### `specs/` — Feature Specifications

**Structured feature planning** using Kiro Spec format.

- ✅ Requirements
- ✅ Design
- ✅ Tasks
- ✅ Status tracking

**Managed via Kiro Spec workflow.**

## 🎯 Usage Principles

### What Goes in `.kiro/`?

**DO put here:**
- ✅ Team-specific conventions
- ✅ Project-specific patterns
- ✅ Internal implementation notes
- ✅ Development guidelines
- ✅ Change history & summaries

**DON'T put here:**
- ❌ Public API documentation → use `/docs`
- ❌ End-user guides → use `/docs`
- ❌ Source code comments → use inline docs
- ❌ Test files → use `/test`

### Steering vs Docs

| Aspect | `steering/` | `docs/` |
|--------|-------------|---------|
| **Purpose** | Guidelines | Reference |
| **Audience** | Developers (always) | Developers (on-demand) |
| **Auto-included** | ✅ Yes | ❌ No |
| **Length** | Concise (<500 lines) | Comprehensive (any length) |
| **Examples** | Code style, patterns | API guides, tutorials |

## 📖 Key Files

### Essential Reading

1. **[steering/project.md](steering/project.md)** — Project overview, what this repo does
2. **[steering/tech-stack.md](steering/tech-stack.md)** — Dependencies, always/never rules
3. **[steering/workflow.md](steering/workflow.md)** — Git, commits, deployment

### Domain-Specific

- **[steering/logging.md](steering/logging.md)** — Logging best practices
- **[steering/backend-conventions.md](steering/backend-conventions.md)** — NestJS patterns

### Reference

- **[docs/logging/](docs/logging/)** — Logging system implementation details
- **[/docs/REQUEST_LOGGING.md](../docs/REQUEST_LOGGING.md)** — Public logging guide

## 🔄 Maintenance

### Adding New Guidelines

1. Create file in `steering/` with frontmatter:
   ```markdown
   ---
   title: My Guideline
   category: backend
   tags: [pattern, example]
   ---
   ```

2. Keep it concise (<500 lines)
3. Focus on "how" not "why"
4. Include examples (DO/DON'T)

### Adding Internal Docs

1. Create file in `docs/[category]/`
2. Update `docs/README.md` index
3. No length limit for reference docs

### Adding Specs

1. Use Kiro Spec workflow
2. Create folder: `specs/[feature-name]/`
3. Required files: `requirements.md`, `design.md`, `tasks.md`

## 🚀 Quick Links

**Public Documentation:**
- [README.md](../README.md) — Main README
- [ARCHITECTURE.md](../ARCHITECTURE.md) — System architecture
- [CONTRIBUTING.md](../CONTRIBUTING.md) — Contribution guide
- [docs/](../docs/) — Public docs folder

**Development:**
- [package.json](../package.json) — Dependencies & scripts
- [.env.example](../.env.example) — Environment variables
- [prisma/](../prisma/) — Database schema

---

**Maintained by:** Backend Team  
**Last updated:** July 2026

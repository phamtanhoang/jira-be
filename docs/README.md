# Documentation

Public-facing documentation for the Jira Clone Backend.

## 📚 Table of Contents

### Getting Started
- [README.md](../README.md) — Project overview
- [ARCHITECTURE.md](../ARCHITECTURE.md) — System architecture
- [CONTRIBUTING.md](../CONTRIBUTING.md) — How to contribute

### Logging & Observability
- **[REQUEST_LOGGING.md](REQUEST_LOGGING.md)** — Complete logging guide (1000+ lines)
- **[LOGGING_QUICK_REFERENCE.md](LOGGING_QUICK_REFERENCE.md)** — 1-page cheat sheet
- **[LOGGING_SYSTEM.md](LOGGING_SYSTEM.md)** — Architecture overview
- **[LOGGING_MIGRATION_GUIDE.md](LOGGING_MIGRATION_GUIDE.md)** — Migration from legacy

### API Documentation
- [Swagger UI](http://localhost:4000/api) — Interactive API docs (when running)

## 🎯 Quick Links by Role

### For Developers

**I want to understand the logging system:**
1. Start: [LOGGING_QUICK_REFERENCE.md](LOGGING_QUICK_REFERENCE.md) (5 min)
2. Deep dive: [REQUEST_LOGGING.md](REQUEST_LOGGING.md) (30 min)
3. Architecture: [LOGGING_SYSTEM.md](LOGGING_SYSTEM.md) (15 min)

**I want to add a new feature:**
1. Check: [ARCHITECTURE.md](../ARCHITECTURE.md)
2. Follow: [CONTRIBUTING.md](../CONTRIBUTING.md)
3. Reference: Steering guides in `.kiro/steering/`

### For DevOps

**Setting up logging:**
1. Config: See `.env.example` (logging section)
2. Production setup: [REQUEST_LOGGING.md § Output Modes](REQUEST_LOGGING.md#-output-modes)
3. Monitoring: [REQUEST_LOGGING.md § Performance](REQUEST_LOGGING.md#-performance-impact)

**Troubleshooting:**
- [REQUEST_LOGGING.md § Troubleshooting](REQUEST_LOGGING.md#-troubleshooting)
- [LOGGING_QUICK_REFERENCE.md § Common Tasks](LOGGING_QUICK_REFERENCE.md#-common-tasks)

### For Product Managers

**Understanding the system:**
- [README.md](../README.md) — What this system does
- [ARCHITECTURE.md](../ARCHITECTURE.md) — How it's built
- Business value: [.kiro/docs/logging/SUMMARY.md](../.kiro/docs/logging/SUMMARY.md)

## 📖 Document Types

| Type | Location | Audience | Length |
|------|----------|----------|--------|
| **Quick Reference** | [LOGGING_QUICK_REFERENCE.md](LOGGING_QUICK_REFERENCE.md) | Everyone | 1-2 pages |
| **Complete Guide** | [REQUEST_LOGGING.md](REQUEST_LOGGING.md) | Developers | Comprehensive |
| **Architecture** | [LOGGING_SYSTEM.md](LOGGING_SYSTEM.md) | Tech leads | Overview |
| **Migration** | [LOGGING_MIGRATION_GUIDE.md](LOGGING_MIGRATION_GUIDE.md) | Developers | Step-by-step |
| **Internal** | `.kiro/docs/` | Team only | Varies |

## 🔄 Internal Documentation

For team-specific context, see [.kiro/docs/](.kiro/docs/).

**Structure:**
```
.kiro/
├── docs/                    # Internal docs
│   └── logging/            # Logging internals
├── steering/               # Always-on guidelines
└── specs/                  # Feature specifications
```

## 📝 Contributing to Docs

### Adding New Documentation

**Public docs** (user-facing):
```bash
# Add to docs/
docs/
├── NEW_FEATURE.md         # Your new doc
└── README.md              # Update index
```

**Internal docs** (team-only):
```bash
# Add to .kiro/docs/
.kiro/docs/
├── [category]/
│   └── YOUR_DOC.md
└── README.md              # Update index
```

### Documentation Standards

- ✅ Use Markdown
- ✅ Include table of contents for long docs
- ✅ Add examples (DO/DON'T)
- ✅ Keep line length < 80 chars (for readability)
- ✅ Link related docs

## 🆘 Support

**Questions?**
- Check docs above
- Search existing issues
- Ask in team chat

**Found a bug in docs?**
- Open an issue
- Submit a PR with fix

---

**Last updated:** July 2026  
**Maintained by:** Backend Team

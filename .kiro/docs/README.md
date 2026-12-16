# Kiro Documentation Structure

Internal documentation for the Jira Backend project.

## 📁 Structure

```
.kiro/docs/
├── README.md                    # This file
├── logging/                     # Logging system internal docs
│   ├── CHANGELOG.md            # Detailed changelog
│   ├── IMPLEMENTATION_SUMMARY.md # Technical summary
│   ├── REFACTOR_COMPLETE.md    # Completion report
│   └── SUMMARY.md              # Executive summary
└── [future]/                    # Other internal docs
```

## 📚 Public Documentation

Public-facing documentation lives in `/docs`:

```
docs/
├── REQUEST_LOGGING.md          # Complete logging guide (public)
├── LOGGING_SYSTEM.md           # Architecture overview (public)
├── LOGGING_MIGRATION_GUIDE.md  # Migration guide (public)
├── LOGGING_QUICK_REFERENCE.md  # Quick reference (public)
└── API_LOGGING.md              # Legacy (to be archived)
```

## 🎯 When to Use `.kiro/docs/` vs `/docs`

### Use `.kiro/docs/` for:
- ✅ Internal implementation details
- ✅ Change logs and summaries
- ✅ Development notes
- ✅ Refactoring reports
- ✅ Team-specific context

### Use `/docs` for:
- ✅ Public API documentation
- ✅ User-facing guides
- ✅ Getting started tutorials
- ✅ Architecture overviews
- ✅ Migration guides

## 📖 Related

- [Steering Rules](.kiro/steering/) — Development guidelines
- [Specs](.kiro/specs/) — Feature specifications
- [Source Docs](src/core/logging/README.md) — Module-level docs

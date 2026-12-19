# Change Log

All notable changes to the **AJ-Theme** extension are documented in this file.

## [1.3.1] - 2026-12-19

### Improved
- Updated extension description in `package.json` to showcase all three editions (Cyberpunk, Midnight OLED Dark, and Daylight Crisp Light).
- Enhanced `README.md` extension details page with an editions comparison table, language support highlights, and prominent rating links.

## [1.3.0] - 2026-12-19

### Added
- **AJ-Theme — Light (Daylight Crisp):** Added a glare-free light mode (`#F8FAFC`) with high-contrast slate typography (`#0F172A`) and tuned cerulean, magenta-rose, emerald, violet, and amber syntax colors.
- Registered Light theme (`uiTheme: "vs"`) in `package.json`, `pack.js`, and CI validation.

## [1.2.0] - 2026-12-19

### Added
- **In-Editor Rating & Review:** Added `AJ-Theme: Rate & Review Extension` command (`aj-theme.rate`) and a polite, one-time rating prompt with direct links to VS Code Marketplace, Open VSX, and GitHub.
- **Universal Packaging & CI/CD:** Added GitHub Actions workflow (`.github/workflows/release.yml`) to validate themes, build `.vsix` packages via `@vscode/vsce`, attach `.vsix` to GitHub Releases, and support automated publishing to VS Code Marketplace and Open VSX.
- **MIT `LICENSE` file** and `galleryBanner` metadata for Marketplace presentation.
- **VS Code Web (`browser`) entry point** and broader engine compatibility (`^1.70.0`).

### Improved
- Updated `pack.js` to dynamically read `package.json`, include `extension.js` and `LICENSE`, and generate full VSIX manifest metadata.
- Updated `README.md` with Marketplace/Open VSX/Rating badges, multi-PC installation options, and direct review links.

## [1.1.0] - 2026-12-01

### Added
- Added **AJ-Theme — Dark (Midnight OLED)** edition (`#04050A`).
- Rebranded extension to **AJ-Theme** (`AmineJhilel.aj-theme`).

## [1.0.0] - 2026-11-30

### Initial Release
- Initial release of AJ-Neon — Cyberpunk Dark Theme.
- Complete workbench customization (Activity bar, Status bar, Side bar, Tabs, Breadcrumbs, Terminal, Minimap).
- High-contrast syntax highlighting for JS/TS, React, HTML, CSS, PHP, Blade, Python, Java, C#, C++, SQL, Bash, JSON, and Markdown.
- Custom neon identity and icon.

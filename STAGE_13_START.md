# Stage 13 — Desktop Wrapper & Advanced Deployment — PLANNED

## 🎯 Objective

Wrap the web-based Ultra-Lightweight AI Agent into a native desktop application using **Tauri (Rust + WebView)** for true desktop integration.

## 📋 Requirements

- **Tauri CLI** installed (`cargo install tauri-cli`)
- **Rust toolchain** (stable) — not currently installed in this environment
- **WebView2** on Windows (already present on Windows 10+)

## 🔧 Implementation Plan

1. **Initialize Tauri project** in `tauri-app/` directory
2. **Configure** `tauri.conf.json` to use the existing `dist/` as frontend assets
3. **Add native capabilities**:
   - File system access (native dialogs, permissions)
   - System tray integration
   - Auto-updater
   - Native menu bar
   - Window state persistence
4. **Build** native binaries for Windows (`.msi`, `.exe`), macOS (`.dmg`), Linux (`.AppImage`, `.deb`)
5. **Test** native performance vs web version

## 📦 Current Blockers

- **Rust/Cargo not installed** in current environment (subagent reported: "no Rust/cargo")
- **Tauri dependencies** require system libraries (WebView2, etc.)

## ✅ Alternative Path (if Tauri unavailable)

- **Electron wrapper** as fallback (requires Node.js + Electron, heavier but works without Rust)
- **PWAs** with service worker for offline support

## 🚀 Next Stage (Stage 14)

> Stage 14 will focus on **cloud deployment options** (Vercel, Netlify, Docker) and **CI/CD pipeline** for automated builds.

---

**Этап 13 спланирован. Переходим к следующему этапу.**
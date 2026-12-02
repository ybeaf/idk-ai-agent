# Stage 14 — Cloud Deployment & CI/CD — PLANNED

## 🎯 Objective

Enable cloud hosting of the Ultra-Lightweight AI Agent and set up automated CI/CD for builds and releases.

## 📦 Deployment Options

| Option | Platform | Pros | Cons |
|--------|----------|------|------|
| **Static Hosting** | Vercel / Netlify / GitHub Pages | Free, fast, automatic SSL | No backend logic |
| **Container** | Docker / Kubernetes | Portable, full control | Heavier infrastructure |
| **Serverless** | AWS Lambda / Vercel Functions | Scale to zero | Cold starts |

## 🔧 CI/CD Pipeline Plan

1. **GitHub Actions workflow** (`.github/workflows/ci.yml`):
   - Run `npm install`
   - Run `npx tsc --noEmit` (TypeScript check)
   - Run `npm run build` (production build)
   - Run full test suite (`npx tsx testFull.js`, etc.)
   - Deploy `dist/` to chosen platform

2. **Release automation**:
   - Tag releases (`v1.0.0`, `v1.0.1`, ...)
   - Auto-generate changelog from commit messages
   - Publish ZIP artifacts to GitHub Releases

## 🐳 Dockerfile (Optional)

```
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 5173
CMD ["npm", "run", "dev"]
```

## 🚀 Next Stage (Stage 15)

> Stage 15 will focus on **advanced AI capabilities**: reasoning chains, tool calling improvements, multi-agent orchestration, and enhanced memory vector search.

---

**Этап 14 спланирован. Переходим к следующему этапу.**
# VR Classroom (沉浸式VR真课堂)

A WebXR-based virtual classroom demo built with Three.js. Experience immersive learning environments where 3D teaching aids come to life — from geometry visualizations to historical settings.

## Features

- **WebXR support**: Full VR experience with controller interaction
- **Multiple themes**: Math (geometry), History (稷下学宫), Biology (rainforest)
- **Interactive 3D**: Drag formulas on the blackboard to expand 3D teaching aids
- **Orbit controls**: Desktop fallback with mouse/touch orbit controls
- **Immersive atmosphere**: Fog, lighting, and visual effects

## Tech Stack

- **Three.js** (^0.164.1) — 3D rendering engine
- **@tweenjs/tween.js** — Smooth animations
- **troika-three-text** — High-quality 3D text rendering
- **Vite** — Build tool and dev server
- **WebXR API** — VR/AR device integration

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

Open `http://localhost:5173` in your browser. For VR, click the "Enter VR" button (requires a WebXR-compatible headset).

## Project Structure

```
vr-classroom/
├── index.html          # Entry HTML
├── package.json        # Dependencies and scripts
├── package-lock.json   # Lock file
├── vite.config.js      # Vite configuration (if present)
├── src/
│   ├── main.js         # Main application (587 lines, Three.js scene)
│   └── style.css       # Styles
└── dist/               # Production build output
```

---

# 沉浸式VR真课堂

基于Three.js构建的WebXR虚拟课堂演示。体验沉浸式学习环境，3D教具触手可及——从几何可视化到历史场景。

## 功能特点

- **WebXR支持**：完整的VR体验，支持手柄交互
- **多主题切换**：数学（几何空间）、历史（稷下学宫）、生物（雨林）
- **交互式3D**：拖动黑板上的公式展开3D教具
- **桌面模式**：支持鼠标/触控轨道控制
- **沉浸式氛围**：雾气、光照和视觉效果

## 技术栈

- Three.js — 3D渲染引擎
- @tweenjs/tween.js — 平滑动画
- troika-three-text — 高质量3D文字渲染
- Vite — 构建工具和开发服务器

## 快速开始

```bash
npm install    # 安装依赖
npm run dev    # 启动开发服务器
npm run build  # 生产构建
```

在浏览器中打开 `http://localhost:5173`。VR模式下点击"Enter VR"按钮（需要WebXR兼容的头显设备）。

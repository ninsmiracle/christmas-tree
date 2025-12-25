# DREAMYXMAS（小白启动指南）

这是一个基于 **React 19 + TypeScript + Vite + @react-three/fiber/three.js + TailwindCSS** 的 3D 圣诞树互动页面项目。

## Step-by-step（从 0 到跑起来）

### 0. 准备环境
- **安装 Node.js**（建议 Node 18+ / 20+）
- 打开终端（Windows 用 PowerShell，macOS/Linux 用 Terminal）

### 1. 进入项目目录
在终端里执行（把路径换成你自己的项目路径）：

```bash
cd /path/to/christmas_tree_pink
```

### 2. 安装依赖（只需要第一次执行）

```bash
npm install
```

### 3. 启动开发模式（本机访问）

```bash
npm run dev
```

看到类似输出表示成功：

```text
Local:   http://localhost:5173/
Network: http://192.168.x.x:5173/
```

在浏览器打开 `Local` 地址即可看到页面。

## 手机/广告屏（局域网访问）

### 1. 确保同一个 Wi-Fi
手机/广告屏 和 电脑必须连同一个局域网（同一个路由器）。

### 2. 使用 Network 地址访问
把终端里打印出来的 `Network` 地址（例如 `http://192.168.1.100:5173/`）复制到手机浏览器打开。

### 3. 如果手机打不开（最常见原因）
- **电脑防火墙拦截了端口 5173**：放行 5173（或临时关闭防火墙验证）
- **公司网络隔离**：同 Wi-Fi 但设备之间互相不可见（需要换网络/热点）

## 常用命令

- **开发模式**：

```bash
npm run dev
```

- **构建生产包**：

```bash
npm run build
```

- **本地预览生产包（同样支持局域网）**：

```bash
npm run preview
```

## 手势模式（可选）
点击页面里的 **GESTURE MODE** 会请求摄像头权限；如果浏览器拦截，请在地址栏的权限设置里允许摄像头。

# Carp — 个人网站

Carp（李玉清）的个人网站源码。线上地址：**https://ca2p.cn/**

## 内容

- **首页**：I'm Carp / 我是 Carp，白色北极熊徽章
- **About**：信息系统与攻防博弈的交汇处
- **Works**：探微、清鉴、CTF 自动化插件
- **Skills**：安全能力分类
- **Experience**：2022–2026 年经历时间线
- **Awards**：14 项获奖，附证书图
- **Thoughts**：当执行变得免费，人还剩下什么？
- **Contact**：邮箱、GitHub、Bonjour、博客

英文版在 `assets/en.html`，可翻转的名片页在 `card/`（https://ca2p.cn/card）。

## 技术

纯静态 HTML / CSS / JS，无构建步骤，无后端。设计灵感来自 [ttyyyyy.online](https://ttyyyyy.online/)。

## 本地预览

```bash
# 任选其一
open index.html
# 或
python3 -m http.server
```

## 部署

推送到 `main` 分支后，GitHub Pages 自动发布。自定义域名 `ca2p.cn`（CNAME 文件在仓库中）。仓库须保持公开，否则免费版 GitHub Pages 无法发布。

## 目录

```
index.html          首页
assets/             资源：en.html（英文版）、favicon、证书与图片
card/               名片页（可翻转卡片）
```

## 联系

- 博客：https://www.cnblogs.com/LeapCarp
- GitHub：https://github.com/CarpSec
- Bonjour：https://bonjour.bio/carpsec

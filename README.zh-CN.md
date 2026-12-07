# DSH 折叠左侧栏

[English](README.md) · 简体中文

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 提供折叠侧栏、会话搜索弹窗和 Windows 页面历史的社区插件。

![DSH 折叠侧栏预览](docs/sidebar.png)

## 功能

- **折叠侧栏**保留鲸鱼图标和其他原有导航入口，重新打开 DSH 时恢复上次的展开或收起状态。Windows 上将鼠标移到鲸鱼图标，可按项目浏览并直接打开历史会话，侧栏保持收起。工作区保留选择文件夹和搜索。原生「更多」菜单位于底部，有可用更新时在其上方显示下载按钮。
- **会话搜索**在展开和收起侧栏时都打开同一个弹窗。Windows 桌面端默认用 `Ctrl+K`，网页版沿用 DSH 设置。可滚动查看最近会话，搜索标题和正文，用方向键和回车打开会话，按 `Esc` 关闭。
- **页面历史**在 Windows 标题栏提供后退和前进按钮，按当前窗口的访问顺序切换会话和主区页面。没有可前往的页面时，相应按钮置灰。

## 兼容性

支持 [DSH 0.2.2-rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5) 的 Windows 桌面端和 Chromium 网页端。较窄的网页视口沿用 DSH 的侧栏抽屉。

## 安装与卸载

### 在 DeepSeek Harness 中安装

打开 DeepSeek Harness 的「插件」页面，搜索 `dsh-left-sidebar-collapse`，找到对应插件后点击「安装」。

### 通过命令行安装

选择你使用的 DSH profile，从 npm 安装最新的已发布版本。Windows 桌面端请使用桌面应用自带的 `dsh`。

```sh
dsh plugin --profile desktop add dsh-left-sidebar-collapse@latest
dsh plugin --profile web add dsh-left-sidebar-collapse@latest
```

安装或升级后，重启对应的 DSH 实例。卸载时使用同一个 profile。

```sh
dsh plugin --profile desktop remove dsh-left-sidebar-collapse
dsh plugin --profile web remove dsh-left-sidebar-collapse
```

如需安装本地版本，请见[从源码构建](#从源码构建)。

## 数据处理

插件通过 DSH 的会话服务读取当前可见会话和搜索摘要。正文搜索由运行当前 DSH profile 的主机处理，主机在第一次搜索时创建内存索引。插件没有独立的遥测、搜索服务器或外部网络请求。页面历史保存在当前窗口内存中。

## 从源码构建

需要 Node.js 22.18 或更新版本。GitHub Actions 在 Windows 和 Linux 上执行 TypeScript 类型检查、测试和打包校验。

```sh
npm ci
npm test
npm run check:package
```

在 PowerShell 中运行以下命令，将安装包生成到 `dist/` 并安装到 Windows 桌面端。

```powershell
$pluginPackage = npm run pack:local --silent
dsh plugin --profile desktop add (Resolve-Path -LiteralPath $pluginPackage).Path
```

在 POSIX shell 中安装到 Web profile。

```sh
plugin_package="$(npm run pack:local --silent)"
dsh plugin --profile web add "./$plugin_package"
```

安装后，重启对应的 DSH 实例。

## 许可证

本插件采用 [MIT 许可证](LICENSE)。预览所示的宿主界面、图标及插件使用的 React 运行环境由 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/LICENSE) 提供。

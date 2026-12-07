# DSH Left Sidebar Collapse

English · [简体中文](README.zh-CN.md)

A community plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) with a compact sidebar, a conversation search dialog, and Windows page history.

![Collapsed DSH sidebar](docs/sidebar.png)

## Features

- **Compact sidebar.** The collapsed rail keeps the whale icon and existing navigation entries. DSH restores the last expanded or collapsed state when it reopens. On Windows, hover over the whale to browse projects and open any of their past conversations without expanding the sidebar. The workspace section keeps the folder picker and search. The native More menu stays at the bottom, with a download button above it when an update is available.
- **Conversation search.** Open the same dialog with the sidebar expanded or collapsed. Windows desktop defaults to `Ctrl+K`, and the web app uses the shortcut configured in DSH. Scroll through recent conversations, search titles and message content, use the arrow keys and Enter to open a result, or press `Esc` to close the dialog.
- **Page history.** Windows title-bar arrows move between conversations and main panels visited in the current window. Each arrow is disabled when there is no page in that direction.

## Compatibility

Supports the Windows desktop and Chromium web editions of [DSH 0.2.2-rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5). Narrow web viewports use the DSH navigation drawer.

## Installation

### Install from DeepSeek Harness

Open **Plugins** in DeepSeek Harness, search for `dsh-left-sidebar-collapse`, and click **Install** on the matching result.

### Install from the command line

Install the latest published version from npm using your DSH profile. For Windows desktop, run the `dsh` command bundled with the desktop app.

```sh
dsh plugin --profile desktop add dsh-left-sidebar-collapse@latest
dsh plugin --profile web add dsh-left-sidebar-collapse@latest
```

Restart the corresponding DSH instance after installation or upgrade. To uninstall, use the same profile.

```sh
dsh plugin --profile desktop remove dsh-left-sidebar-collapse
dsh plugin --profile web remove dsh-left-sidebar-collapse
```

To install a local version, see [Build from source](#build-from-source).

## Data handling

The plugin reads visible conversations and search snippets through DSH. For full-text search, DSH sends the query to the host running the active profile, which builds an in-memory index on first use. The plugin makes no external network requests and runs no telemetry or separate search service. Page history remains in memory for the current window.

## Build from source

Requires Node.js 22.18 or later. GitHub Actions checks TypeScript, tests, and packaging on Windows and Linux.

```sh
npm ci
npm test
npm run check:package
```

These PowerShell commands build an archive in `dist/` and install it into the Windows desktop profile.

```powershell
$pluginPackage = npm run pack:local --silent
dsh plugin --profile desktop add (Resolve-Path -LiteralPath $pluginPackage).Path
```

Use these commands for the Web profile in a POSIX shell.

```sh
plugin_package="$(npm run pack:local --silent)"
dsh plugin --profile web add "./$plugin_package"
```

Restart the corresponding DSH instance after installation.

## License

This plugin is available under the [MIT License](LICENSE). [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/LICENSE) provides the host UI, icons, and React runtime shown or used by the plugin.

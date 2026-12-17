# LeafBook 的可选 ChatGPT 登录组件

这是 [LeafBook](https://github.com/Car1sK/leafbook) 的可选登录组件。单独安装后，LeafBook 可以在本机发起 ChatGPT 授权、管理多个账号，并接收流式回答、用量与支持的联网来源。本仓库只包含登录组件源码、依赖声明和打包成品，不含个人配置、令牌、书本或主程序安装包。

**仅限许可允许的非商业用途。** 使用或分发前请先阅读 [组件许可](LICENSE)；商业用途需要另行取得 OpenAI 的书面授权。

## 安装

1. 打开 [登录组件文件](download/sign-in-chatgpt-leafbook-0.3.4.sb-login)，点击页面右上角的 **Download raw file** 下载原始文件（不要用浏览器 `Ctrl+S` 保存网页；若浏览器自动加上 `.txt` 后缀，直接选中即可，主程序会按内容校验）。
2. 在 LeafBook 0.3.4 的设置中打开「ChatGPT 账号登录」，阅读授权说明后点击「选择文件并安装」，选中刚下载的文件。也可以在 LeafBook 主程序根目录执行 `npm run enable:chatgpt -- <文件路径>`。
3. 主程序会按内置 SHA-256 核对文件完整性和版本，通过后再加载。完成浏览器里的授权流程后才会连接账号；账号权限与额度共享以服务端返回为准。

## 本地重建与校验

需要 Node.js 24。以下命令可在仓库根目录直接重编并核对产物，测试使用临时目录和本地模拟服务，不需要真实账号登录：

```sh
npm ci --ignore-scripts
npm run build
npm run check
npm test
```

[download/](download/) 中的单文件内置运行代码、修改说明、组件许可及实际打包依赖的第三方许可（包括 OpenAI SDK 内嵌的 `qs` BSD-3-Clause 与 `partial-json-parser` MIT）。[SHA256SUMS](download/SHA256SUMS) 应与 LeafBook 主程序内置摘要一致。请勿把 `.sb-login` 文件提交到 LeafBook 主程序仓库。

## 来源与许可

本组件基于 [OpenAI Sign-in with ChatGPT Devkit](https://github.com/openai/sign-in-with-chatgpt-devkit/tree/0a36fefeb913055c8c7a1a29b63d82b96b2e841a) 的固定提交，只保留本地服务端登录与请求所需的 `@siwc/local` 部分。所有修改按相同非商业许可提供，并保留原始版权、[上游第三方声明](THIRD_PARTY_NOTICES.md)及[上游依赖清单](docs/dependency-inventory.json)。

相对上游的改动：

- [packages/local/src/index.ts](packages/local/src/index.ts) 与 [packages/local/test/storage.test.mjs](packages/local/test/storage.test.mjs)：读取凭据时核对当前选定账号，防止切换账号后误用旧请求凭据。
- [packages/local/src/responses.ts](packages/local/src/responses.ts) 与 [packages/local/src/types.ts](packages/local/src/types.ts)：补充联网来源提取、用量上报、流式中断区分与空闲超时。
- [docs/runtime-dependencies.json](docs/runtime-dependencies.json) 与 [docs/runtime-notices.txt](docs/runtime-notices.txt)：按实际打包模块生成运行期依赖与完整许可文本（含 `openai` 内嵌套的 `qs` 与 `partial-json-parser`）。

本组件不含 OpenAI 品牌图标、字体或前端界面组件。文中提及 OpenAI 与 ChatGPT 仅用于说明兼容性，不代表官方背书。

## Installation

For eligible noncommercial use with [LeafBook](https://github.com/Car1sK/leafbook) 0.3.4, open the [0.3.4 component](download/sign-in-chatgpt-leafbook-0.3.4.sb-login) and click **Download raw file** (do not save the GitHub page with `Ctrl+S`). In LeafBook Settings, open **ChatGPT 账号登录** and choose **选择文件并安装** (or run `npm run enable:chatgpt -- <path>` in the LeafBook root directory). LeafBook verifies the SHA-256 digest before loading the file. See [LICENSE](LICENSE) and [runtime notices](docs/runtime-notices.txt).

## Security

如发现安全问题，请通过本仓库的 [Private Vulnerability Reporting](https://github.com/Car1sK/sign-in-chatgpt-leafbook/security/advisories/new) 私下提交；切勿在公开 Issue 中贴出令牌、授权回调链接或凭据内容。

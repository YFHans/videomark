# VideoMark

> 视频看得正投入时，按下暂停，记下这一刻的想法。之后可以回到这个时间点，也可以把轻量笔记交给 AI Agent。
>
> Pause a video, capture a thought at that moment, and return to it later—or share the lightweight notes with an AI agent.

[简体中文](#中文) · [English](#english)

## 中文

### 为什么做 VideoMark

看视频时冒出的想法很容易消失。VideoMark 把想法和视频时间点放在一起，让回顾、搜索和交给 Agent 整理都更直接。

### 功能

- 在 Microsoft Edge 侧栏旁看视频、记想法，尽量不打断观看思路。
- 为想法保存时间点和可选标签；可编辑、删除，并从笔记跳回视频对应位置。
- 视频历史只显示记过想法的视频；按日期浏览视频或笔记，也可搜索标题、作者、想法和标签。
- 单个视频可导出 Markdown；也可按日期或当前筛选结果导出 ZIP。
- 可打开本地录屏做笔记。视频留在本机，不会被复制进笔记或上传。

0.1.0 只支持文字想法；语音记录、转录和视频剪辑/生成暂不包含在此版本中。

### 支持范围

- 浏览器：Windows 上的 Microsoft Edge。
- 网页视频：B 站、小红书、抖音和 YouTube。平台页面和播放器会变化；若无法自动读取时间，可手动输入。
- 本地视频：由 Edge 读取用户选择的本地文件。文件移动后可能需要重新定位或重新授权。

### 安装

本项目尚未上架 Edge 扩展商店，当前通过开发人员模式安装：

1. 从 [Releases 发布页](https://github.com/YFHans/videomark/releases) 下载并解压 VideoMark 0.1.0；如果尚未发布，可先下载本仓库 ZIP 并解压。
2. 在 Edge 地址栏打开 `edge://extensions`，开启“开发人员模式”。
3. 点击“加载解压缩的扩展”，选择解压后的 VideoMark 文件夹（里面应直接能看到 `manifest.json`）。
4. 打开支持的视频页面，点击 Edge 工具栏上的 VideoMark 图标打开侧栏。

### 快速使用

1. 打开网页视频，或在侧栏选择本地录屏。
2. 想记下一个想法时点“记一条”；播放器可读取时会暂停并带入当前时间。也可以手动改时间。
3. 写下想法，可选标签，然后保存。默认 `Ctrl+Enter` 保存，`Shift+Enter` 换行；快捷键可在设置中调整。
4. 在历史资料库搜索或按日期找到视频/笔记，点击时间点返回对应位置。
5. 导出单个 Markdown，或将所选日期/筛选结果打包为 ZIP。

### 数据与隐私

笔记保存在当前 Edge 配置文件的本地扩展存储中，不会自动同步到云端。Markdown 和 ZIP 只包含文本、视频链接或本地视频引用，不包含视频文件。卸载扩展或清理浏览器数据前，请先导出需要保留的笔记。

### 帮助与反馈

使用中遇到问题或有改进建议，请到本仓库的 [Issues](https://github.com/YFHans/videomark/issues) 提交，并尽量注明 Edge 版本、视频平台、页面类型和复现步骤。请勿附上私人视频、笔记或登录信息。

### 维护者

由 [YFHans](https://github.com/YFHans) 维护。当前可先通过 Issues 报告问题或提出功能建议。

### 许可证

当前尚未选择软件许可证。仓库可以公开浏览和 fork，但还没有授予他人使用、修改或再发布代码的许可证；确定后会在此处更新。

## English

### Why VideoMark

Ideas that come up while watching a video are easy to lose. VideoMark keeps each thought next to its timestamp, making it easier to revisit, search, and hand notes to an AI agent.

### Features

- Take notes in the Microsoft Edge sidebar alongside the video, with minimal interruption.
- Attach a timestamp and optional tag to each thought. Edit or delete notes, then jump back to the corresponding moment.
- Video history includes only videos with notes. Browse videos or notes by date, and search titles, creators, thoughts, and tags.
- Export one video's notes as Markdown, or export a date/search selection as a ZIP archive.
- Take notes on local recordings. Video files stay on your computer and are not copied into notes or uploaded.

Version 0.1.0 supports text notes only. Voice capture, transcription, and video editing/generation are not included yet.

### Support

- Browser: Microsoft Edge on Windows.
- Web video sites: Bilibili, Xiaohongshu, Douyin, and YouTube. Site layouts and players can change; enter the timestamp manually when automatic reading is unavailable.
- Local videos: opened from a file you select in Edge. If the file is moved, you may need to locate it again or grant access again.

### Install

VideoMark is not listed in the Edge Add-ons store yet. Install it in developer mode:

1. Download and extract VideoMark 0.1.0 from the [Releases page](https://github.com/YFHans/videomark/releases). If no release is available yet, download and extract the repository ZIP.
2. Open `edge://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the extracted VideoMark folder. You should see `manifest.json` directly inside it.
4. Open a supported video page and select the VideoMark icon in the Edge toolbar to open the sidebar.

### Quick start

1. Open a web video, or choose a local recording from the sidebar.
2. Select **Add thought** when you want to capture an idea. If the player exposes its time, VideoMark pauses and fills in the current timestamp; you can also enter a time manually.
3. Write your thought, optionally add a tag, and save. The defaults are `Ctrl+Enter` to save and `Shift+Enter` for a new line; both shortcuts are configurable.
4. Search or browse the history by date. Select a timestamp to return to that moment.
5. Export a single Markdown file or a ZIP for the selected date/search results.

### Data and privacy

Notes are stored locally in the current Edge profile's extension storage and are not synced to the cloud. Markdown and ZIP exports contain text and video links or local file references, never the video itself. Export any notes you want to keep before uninstalling the extension or clearing browser data.

### Help and feedback

Report bugs or suggest improvements in [GitHub Issues](https://github.com/YFHans/videomark/issues). Include your Edge version, video site, page type, and reproduction steps when possible. Do not attach private videos, notes, or sign-in information.

### Maintainer

Maintained by [YFHans](https://github.com/YFHans). For now, please use GitHub Issues to report bugs or suggest features.

### License

No software license has been selected yet. The repository can be viewed and forked, but no license has been granted for others to use, modify, or redistribute the code. This section will be updated when a license is chosen.

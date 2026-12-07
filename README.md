# VideoMark

> 看视频时，把当下的想法记在时间轴上。回顾时一键回到对应位置，也可以把笔记分享给另一台电脑或 AI Agent。
>
> Capture a thought while watching, keep it on the video timeline, and return to that moment later. Share notes with another computer or an AI agent.

[简体中文](#中文) · [English](#english)

## 中文

### VideoMark 是什么

VideoMark 是一个浏览器扩展，帮助你在观看视频时快速记录想法。笔记与视频时间点关联，可在历史资料库中搜索、回看、备份和分享。

### 0.1.2 功能

- 本版本重点适配 **B 站**。历史笔记按 BV 号和分 P 关联，打开历史视频或笔记可回到对应视频和时间点。
- 可在 **Microsoft Edge 和 Google Chrome** 侧栏中使用。
- 连续记录想法时，每条都保留开始记录的时间，视频照常播放。
- 笔记支持标签、编辑、删除、搜索和按日期浏览。
- 可导出 Agent 易读的 Markdown；可导出可导入 VideoMark 的分享 ZIP。
- 支持本地录屏笔记。视频文件本身始终留在本机。

语音记录、转录和视频剪辑/生成不在 0.1.2 范围内。其他网站可能仍有未完成的适配，本版本不承诺其稳定性。

### 安装

VideoMark 尚未上架浏览器扩展商店。Windows 上可手动安装：

1. 从 [Releases 发布页](https://github.com/YFHans/videomark/releases) 下载 `VideoMark-0.1.2.zip` 并解压。若发布包尚未上传，可从 GitHub 仓库下载 ZIP 并解压。
2. 打开扩展管理页：Edge 输入 `edge://extensions`；Chrome 输入 `chrome://extensions`。
3. 打开“开发人员模式”（Developer mode）。
4. 选择“加载解压缩的扩展”（Load unpacked），选择解压后的文件夹。所选文件夹中应直接能看到 `manifest.json`。
5. 在浏览器扩展菜单中固定 VideoMark，打开 B 站视频，再点 VideoMark 图标打开侧栏。

已有安装时，将新版文件解压到原安装文件夹并覆盖同名文件，再到扩展管理页重新加载 VideoMark，最后刷新视频页面。保留原来的扩展安装项可继续读取浏览器内的历史笔记。

### 快速使用

1. 打开 B 站视频并打开 VideoMark 侧栏。
2. 点想法输入框开始记想法，VideoMark 会记录当前视频时间。如果保存后光标还在框里，接着输入就会记录新一条的起点。视频照常播放。
3. 写下想法，可选填标签，然后用设置中的保存快捷键提交。快捷键可在设置里调整。
4. 在历史资料库按日期、视频或笔记查找；点视频标题、封面或笔记时间点回到视频。
5. 使用“备份资料”保存恢复文件，或用“导出可分享资料 ZIP”分享选中的笔记。

### 本机保存、备份与分享

笔记会自动保存在当前浏览器配置文件中，浏览器重启和正常更新后仍可读取。不同电脑、Edge 与 Chrome、不同浏览器配置之间不会自动同步。

- **本地自动备份**：在历史资料库连接一个本机 JSON 文件，授权后立即写入一份备份。之后保存笔记会自动更新文件。侧栏分别显示「已保存到浏览器」和文件写入后的备份时间，也会提示重新授权。
- **恢复备份**：“备份资料”生成 JSON 文件，包含笔记、视频信息和快捷键；在另一台电脑安装扩展后，可用“导入分享包 / 恢复备份”恢复。
- **分享 ZIP**：包含 Markdown 和 VideoMark 可导入的结构化笔记数据。接收者安装扩展后导入，视频卡片和笔记会合并到他的资料库中。

备份与分享包不包含录屏文件或本地文件授权。跨电脑导入本地录屏笔记后，需要在接收电脑重新选择对应视频文件。网页封面依赖原网站链接时，来源链接失效可能导致封面无法显示。导入会合并资料，不会删除接收者已有笔记。

### 隐私与反馈

VideoMark 不会上传你的笔记或本地视频。反馈问题请到 [GitHub Issues](https://github.com/YFHans/videomark/issues)，并注明浏览器版本、B 站页面类型和复现步骤；请勿附上私人视频、笔记或登录信息。

### 维护者与许可证

由 [YFHans](https://github.com/YFHans) 维护。当前尚未选择软件许可证；仓库可公开浏览和 fork，但暂未授予使用、修改或再发布代码的许可证。

## English

### What is VideoMark?

VideoMark is a browser extension for capturing thoughts while watching videos. Each note is linked to a video timestamp, so you can find it later, jump back, create backups, or share it with an AI agent.

### Features in 0.1.2

- **Bilibili is the focus of this release.** History entries are matched by BV ID and part number; opening a video or note from history returns to the matching video and timestamp.
- Works in the sidebars of **Microsoft Edge and Google Chrome**.
- Capture the start time of each thought while the video keeps playing, including when you write several notes in a row.
- Add tags, edit or delete notes, search, and browse by date.
- Export Agent-readable Markdown or a share ZIP that can be imported into VideoMark.
- Take notes on local recordings. Video files stay on your computer.

Voice capture, transcription, and video editing/generation are outside the scope of 0.1.2. Other websites may still have incomplete adapters and are not covered by this release's stability promise.

### Install

VideoMark is not listed in the browser extension stores yet. On Windows:

1. Download and extract `VideoMark-0.1.2.zip` from the [Releases page](https://github.com/YFHans/videomark/releases). If the release asset is not available yet, download and extract the ZIP from the repository.
2. Open `edge://extensions` in Edge or `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the extracted folder. `manifest.json` must be directly inside the selected folder.
5. Pin VideoMark from the Extensions menu, open a Bilibili video, and select the VideoMark icon to open the sidebar.

To update an existing installation, extract the new files over the original installation folder, reload VideoMark on the extensions page, and refresh the video page. Keeping the existing extension entry preserves access to your browser's note history.

### Quick start

1. Open a Bilibili video and open the VideoMark sidebar.
2. Focus the thought field to capture the current video time. If the cursor stays in the field after saving, start typing to capture the next note's timestamp. The video keeps playing.
3. Write a thought, optionally add a tag, and submit with the save shortcut configured in Settings.
4. Search or browse history by date. Select a video title, cover, or note timestamp to return to it.
5. Use **Back up data** for a recovery file or **Export share ZIP** to share selected notes.

### Local storage, backups, and sharing

Notes are saved in the current browser profile and remain available across browser restarts and normal extension updates. They do not sync automatically between computers, between Edge and Chrome, or between browser profiles.

- **Local auto backup:** Connect a JSON file in History and grant access to create the first backup immediately. Saving notes updates the file automatically. The sidebar shows browser saves, the latest completed file backup, and any request to renew file access.
- **Restore backup:** **Back up data** creates a JSON file with notes, video metadata, and shortcut settings. Install VideoMark on another computer and use **Import share package / Restore backup** to restore it.
- **Share ZIP:** Includes Markdown and structured VideoMark note data. After the recipient installs the extension and imports the ZIP, the video cards and notes are merged into their library.

Backups and share packages do not contain recording files or local file permissions. Local recordings must be selected again on the receiving computer. Web cover images may stop appearing if their source links become unavailable. Import merges data and does not delete the recipient's existing notes.

### Privacy and feedback

VideoMark does not upload your notes or local videos. Report issues in [GitHub Issues](https://github.com/YFHans/videomark/issues). Include your browser version, Bilibili page type, and reproduction steps. Do not attach private videos, notes, or sign-in information.

### Maintainer and license

Maintained by [YFHans](https://github.com/YFHans). No software license has been selected yet; the repository is public to view and fork, but no license is granted to use, modify, or redistribute the code.

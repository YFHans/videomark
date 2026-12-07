# 更新记录 / Changelog

## 0.1.2 — 2026-12-07

### 中文

- 开始记录、保存和编辑笔记时，VideoMark 不会暂停视频。连着记多条时，保留光标即可直接输入下一条，时间点从下一条开始输入时记录。
- 侧栏分别显示浏览器保存和本地 JSON 备份状态。文件写完后显示更新时间，待更新、写入失败和需要重新授权时有对应提示。
- 普通打开视频页时保留播放器位置。主动点击笔记时间点仍可跳回对应位置。

### English

- Starting, saving, or editing a note leaves playback uninterrupted. When the field stays focused, the next note captures its timestamp as soon as you start typing.
- The sidebar shows browser saves and local JSON backup status separately. It displays the backup time after the file is written, with separate messages for pending writes, failures, and renewed permission.
- Opening a video normally preserves its playback position. Selecting a note timestamp still jumps to that moment.

## 0.1.1 — 2026-12-03

### 中文

- 将 B 站作为本版本唯一承诺稳定适配的视频平台；按 BV 号和分 P 关联历史记录与笔记，降低链接格式变化造成的错配。
- 支持 Microsoft Edge 和 Google Chrome 的侧栏安装与使用。
- 想法输入框聚焦时记录时间点；保存笔记不暂停视频，减少对观看和思考的打断。
- 增加本地 JSON 自动备份、手动恢复备份，以及包含可导入笔记数据的分享 ZIP。
- 分享包可在另一台电脑的 VideoMark 中导入，合并视频卡片与笔记，并附带 Markdown 供 Agent 阅读。
- 明确本地录屏文件不进入备份或分享包；接收者需要重新选择本地视频。

### English

- Makes Bilibili the only video site with a stability commitment in this release. History and notes are matched by BV ID and part number to reduce mismatches caused by URL variations.
- Supports the sidebar experience in Microsoft Edge and Google Chrome.
- Captures the timestamp when the thought field receives focus. Saving a note does not pause playback, reducing interruptions while watching and thinking.
- Adds local JSON auto-backup, manual backup restoration, and a share ZIP containing importable note data.
- Share packages can be imported into VideoMark on another computer, merging video cards and notes while including Markdown for Agents.
- Clarifies that local recording files are not included in backups or share packages; recipients must select local videos again.

## 0.1.0 — 2026-12-03

### 中文

- 首个可用版本：在浏览器侧栏为网页视频和本地录屏记录带时间点的想法。
- 提供标签、编辑、删除、搜索、日期历史和跳回笔记位置。
- 提供单视频 Markdown 导出和按日期/筛选结果导出 ZIP。

### English

- First usable release: capture timestamped thoughts beside web videos and local recordings in the browser sidebar.
- Includes tags, editing, deletion, search, date-based history, and seeking back to a note.
- Provides single-video Markdown export and ZIP export filtered by date or search.

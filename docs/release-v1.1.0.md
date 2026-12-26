## 安装范围与桌面版更新

**[下载 Windows x64 安装包](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.1.0/ASC27-Hardware-Lab-1.1.0-x64.msi)** · [免安装训练包](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.1.0/ASC27-Hardware-Lab-1.1.0-offline.zip) · [SHA-256 校验清单](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.1.0/SHA256SUMS.txt)

**v1.0.0 和 v1.0.1 的用户需要手动下载这次更新。** 保存方案后关闭实验室，保留原安装范围即可直接升级。若希望改成全机共用，请先卸载旧版，再运行新版安装包。已经保存的个人训练记录会保留。

### 个人电脑与机房

- 默认选“仅为当前用户安装”，在个人桌面和开始菜单创建快捷方式。
- 共用电脑可选“为所有用户安装”，需要管理员授权。程序由多个账户共用，个人训练记录和更新设置相互独立。
- 两种模式都可在下一步更改安装位置，支持保留原来的自定义目录。

![选择安装范围](https://raw.githubusercontent.com/yusir05999-jackson/asc27-hardware-lab/v1.1.0/docs/install-scope.png)

### 获取后续更新

Windows 桌面版启动时自动检查本仓库最新正式版。打开“资料与规则”可以手动检查，也可关闭自动检查。检测到新版后，点击“下载更新”。文件通过 SHA-256 校验后，再由你确认是否关闭程序并打开安装向导。软件不会在训练过程中自行重启。

离线训练不受网络状况影响。免安装网页不会主动联网检查更新。MSI 未做代码签名，Windows 可能提示发布者未知。

[查看安装命令和更新说明](https://github.com/yusir05999-jackson/asc27-hardware-lab/tree/v1.1.0#检查更新)

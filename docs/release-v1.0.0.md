## 第一次使用

- **[Windows x64 安装包](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.0.0/ASC27-Hardware-Lab-1.0.0-x64.msi)** 适用于 Windows 10 / 11。双击 MSI 安装后，从桌面或开始菜单打开“ASC27 超算硬件实验室”。
- **[免安装训练包](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.0.0/ASC27-Hardware-Lab-1.0.0-offline.zip)** 适合机房和集中分发。先解压，再用 Chrome 或 Edge 打开 `ASC27-超算硬件实验室.html`。内含训练单和三份练习文件。

两个版本都可离线训练。打开右上角的“训练包”，直接载入 A 电力预算、B 单机排查或 C 机柜排障。切换电脑或版本前请先导出 JSON。

## 这次可以练什么

- 拆开双路服务器，观察 GPU 和 RDMA 网卡，再抽出刀片节点对比供电与散热。
- 从空机柜开始，拖拽上架、装卡、连接交流电、管理网和 IB 计算网。模拟开机后按自检提示排障。
- 参考四支往届队伍的公开资料，设计自己的方案，比较单机和整群的功耗余量。

本项目用于备赛教学。5,000 W 是 ASC26 的历史训练预算，ASC27 规则以当届官方通知为准。功耗与开机过程均为模拟。

## 安装与校验

桌面版使用 WebView2，三维显示需要 WebGL 2。MSI 未做代码签名，Windows 可能显示发布者未知。可在下载目录运行下方命令，与 [SHA256SUMS.txt](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.0.0/SHA256SUMS.txt) 逐项核对。

```powershell
Get-FileHash .\ASC27-Hardware-Lab-1.0.0-x64.msi -Algorithm SHA256
Get-FileHash .\ASC27-Hardware-Lab-1.0.0-offline.zip -Algorithm SHA256
```

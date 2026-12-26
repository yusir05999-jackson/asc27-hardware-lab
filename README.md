# ASC27 超算硬件实验室

在拿到实机前，先练一遍服务器拆解、机柜上架、装卡、接线和开机排障。支持离线训练和 JSON 方案互换。本项目是非官方备赛工具，采用 ASC25、ASC26 历史案例。**5,000 W 是 ASC26 训练预算，ASC27 以当届官方规则为准。**

**[下载 Windows x64 安装包](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.1.0/ASC27-Hardware-Lab-1.1.0-x64.msi)** · [下载免安装训练包](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/download/v1.1.0/ASC27-Hardware-Lab-1.1.0-offline.zip) · [发布记录与校验值](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/latest)

![拆解学习界面，配有两张 GPU 的 2U 计算节点](docs/home.png)

## 开始训练

| 版本 | 如何打开 |
| --- | --- |
| Windows 10 / 11 x64 | 双击 MSI，先选使用范围，点“下一步”选择安装位置。安装后从桌面或开始菜单打开。 |
| 免安装版 | 完整解压 ZIP，用 Chrome 或 Edge 打开 `ASC27-超算硬件实验室.html`。训练单与三份练习 JSON 也在压缩包中。 |

**从 v1.0.0 或 v1.0.1 升级**需要手动下载一次新版 MSI。保存方案、关闭实验室，保留“仅为当前用户安装”即可直接升级。若要改为所有用户共用，请先卸载旧版，再运行新版安装程序。卸载会保留已保存的个人训练记录，重要方案也可以提前导出 JSON。

| 安装范围 | 适用情况 | 默认位置 |
| --- | --- | --- |
| 仅为当前用户安装（默认） | 个人电脑，或没有管理员权限的账户 | `%LOCALAPPDATA%\ASC27 Hardware Lab` |
| 为所有用户安装 | 机房共用电脑，需要管理员授权。程序与快捷方式共享，训练记录和更新设置按 Windows 账户保存 | `%ProgramFiles%\ASC27 Hardware Lab` |

两个选项都支持手动输入路径或点“浏览”。共用电脑建议保留默认目录。更换安装范围前要先卸载原安装，避免两份程序的快捷方式冲突。

<details>
<summary>查看安装界面与批量安装命令</summary>

![选择安装范围](docs/install-scope.png)
![自定义安装位置](docs/install-location.png)

在下载目录中执行以下命令可为当前用户静默安装到指定位置。请按实际盘符和权限修改路径。

```powershell
msiexec.exe /i ".\ASC27-Hardware-Lab-1.1.0-x64.msi" INSTALLDIR="D:\Apps\ASC27" /qn /norestart
```

全用户静默安装请在管理员 PowerShell 中执行，使用系统程序目录。

```powershell
msiexec.exe /i ".\ASC27-Hardware-Lab-1.1.0-x64.msi" ALLUSERS=1 /qn /norestart
```

</details>

安装包未做代码签名，Windows 可能提示发布者未知。请从本仓库的 [Releases](https://github.com/yusir05999-jackson/asc27-hardware-lab/releases) 下载，在 PowerShell 中用 `Get-FileHash .\ASC27-Hardware-Lab-1.1.0-x64.msi -Algorithm SHA256` 与同版 `SHA256SUMS.txt` 核对。机房限制安装时可直接选免安装版。

桌面版建议使用 .NET Framework 4.8 和 [WebView2 Runtime](https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution)。若 WebView2 初始化失败，程序会尝试用默认浏览器打开本地网页。三维显示需要 WebGL 2，无法启用时可使用二维模式。查阅外部资料原文需要联网。

## 检查更新

从 v1.1.0 起，Windows 桌面版默认在启动后自动检查此仓库的 GitHub 最新正式版。打开“资料与规则”可以查看版本、手动检查或关闭自动检查。检查更新不上传训练记录、硬件方案或个人文件。无法联网时可以正常训练。免安装版与浏览器回退模式不会主动联网检查更新。

收到新版提示后，先保存当前方案，再点“查看更新 → 下载更新”。程序核对 SHA-256，通过后询问是否关闭实验室并打开安装向导。确认后按向导完成升级，默认沿用原来的安装范围和目录。若选择“否”，可继续训练，之后可以再下载。全用户更新可能需要管理员授权。

<details>
<summary>查看更新入口</summary>

![桌面版更新设置](docs/updates.png)

</details>

## 第一次练习

1. **拆解学习**。在“计算节点”拖动拆解滑块，点击 GPU 查看金手指和辅助供电。切到“刀片机箱”，抽出 B04，比较两种服务器的散热与供电位置。
2. **自定义组装**。拖入三台服务器和两台交换机，安装网卡与加速卡，连接电源、管理网和计算网，再模拟开机。也能先选器材，再点目标。遇到故障先看提示中的节点和端口。
3. **训练包**。可直接载入 A 电力预算、B 单机排查、C 机柜排障。推荐两人一组，按[队内训练单](队内训练单.txt)轮换操作和复核，约 60 分钟。

![机柜背面的供电、管理网和 IB 计算网接线示例](docs/rig-cabled.png)

## 保存与复盘

切换电脑、浏览器或版本前先导出 JSON。桌面版与独立网页各自保存本地数据，卸载时保留桌面版的用户数据。A、B 在“我的方案”导入，C 在“保存机柜”导入。机柜文件保存机位、装卡、供电、端口和负载，重新导入时回到关机状态。实操机柜可复制为快速配置，复制后独立编辑，机柜连线不写入快速配置文件。

12U 机柜练习使用 ASC26 的历史硬件和功率预算，预装导轨、双路 CPU、内存、系统盘、管理网口与侧边 PDU。每台服务器占连续 2U，向上安装。另设两台 1U 交换机，每台展示五个逻辑端口。演示一条交流输入和每张 GPU 一条辅助供电。以上是实训布局。模拟开机只核对本页记录的设备、线缆与估算功率，不执行固件、驱动、系统或 HPL，不预测实际性能。

<details>
<summary>队长参考 · 展开查看三项练习的排障步骤与边界答案</summary>

### C 机柜排障

| 自检阶段 | 故障 | 复核方法 |
| --- | --- | --- |
| POST | N02 第一张 H100 缺辅助供电 | 将 N02 的 AC 从背面拔掉，给 GPU 1 接机内供电线，再接回 PDU |
| 计算网 | N03 的 OSFP 未接线 | 接入 IB 交换机空闲端口，确认全柜 11 条线 |
| 负载 | 整群 4,739 W，但 N02 达 2,043 W | 将每卡参考功率调至 94%，单机最高 1,998 W，整群 4,694 W。95% 时该节点为 2,006 W |

### A 与 B 功耗预算

| 练习 | 起始状态 | 只改每卡参考功率占比后的结果 | 再多一个百分点 |
| --- | --- | --- | --- |
| A 电力预算 | 4 台、8 张 H100，72% 时整群 5,056 W | 61% 时每台 1,157 W，整群 4,728 W，余量 272 W | 62% 时为 4,756 W，余量 244 W，达不到预留目标 |
| B 单机排查 | 3 台，仅 N01 有两卡，100% 时整群 4,739 W，N01 达 2,043 W | 94% 时 N01 为 1,998 W，整群 4,694 W | 95% 时 N01 为 2,006 W，超过单机上限 |

B 的边界答案只用于演算。2 W 的单机余量不足以应对真实负载波动。复盘时让队员提出更稳妥的目标，说明如何用功率计采样、重复运行和最坏情况负载来检查它。

</details>

## 资料与边界

- [ASC26 决赛通知](https://www.asc-events.net/StudentChallenge/ASC26/static/ASC26FinalCompetitionNotification.pdf) 和 [获奖名单](https://asc-events.net/StudentChallenge/ASC26/final-competition.php) 支持 5 kW 整群限制、2 kW 单机限制、至少三台、每台至多两卡及提供的硬件。清华的 [八张 H100](https://www.youtube.com/watch?v=QT4HshoJPTo) 和浙江大学的 [五张 A100 与四张 AMD 卡](https://www.youtube.com/watch?v=xOv_fbqSea8) 来自 Student Cluster Competitions 赛场采访简介。
- [ASC25 决赛通知](https://www.asc-events.net/StudentChallenge/ASC25/static/ASC25_Final_Competition_Notification.pdf) 和 [获奖名单](https://www.asc-events.net/StudentChallenge/History/2025/index.html) 对应 4 kW 整群限制。[上海交大纯 CPU 路线](https://www.hpcwire.com/2025/06/25/asc25-meet-the-teams-revel-in-the-hpc/) 与 [福州大学四机六张 A800](https://www.youtube.com/watch?v=NDHtos8y3i0) 来自赛场报道。
- 各队的设备分布、机箱形态、卡型细分和功耗参数仅作建模假设。网页“资料与规则”列有硬件原文。以 [Lenovo 双路 2U 机型](https://lenovopress.lenovo.com/lp1608-thinksystem-sr665-v3-server) 作为空间布局参考，另用 [HPE Synergy 12000](https://www.hpe.com/psnow/downloadDoc/HPE%20Synergy%2012000%20Frame%20QuickSpecs-c04815113.pdf?id=c04815113) 槽位作结构对照。未核实比赛主机型号。
- 估算将每台的 CPU 负载、板卡负载、内存及其他机内开销相加，再除以效率，向上取整至瓦。各机相加后计入一次网络预算。该预算可改为零以模拟不同计量范围。百分比表示模型中相对于整卡参考功率的用电假设。未测算真实功耗、峰值保护、散热、兼容性或竞赛成绩。
- 自定义允许修改总预算，校验窗口同时保留原年份限制供对照。调整上限不会改变同年的服务器清单。单机、最少节点数、卡位数沿用历史设定。12 台是本页展示容量。尚未核实 [ASC27](https://www.asc-events.net/StudentChallenge/ASC27/Register.php) 决赛规则。

## 维护

交互参考 [elvarofficial/teardown](https://github.com/elvarofficial/teardown)。使用 Three.js 编写几何体和场景，esbuild 内联代码和样式。成品含 Three.js 的 MIT 声明。无需在队员电脑安装依赖。

- 源码在本目录。model.mjs 管理案例、规则及计算，parts.mjs 生成几何体，viewer.mjs 管理相机与交互，lessons.mjs 管理题目，app.mjs 管理界面。
- rig.mjs 负责机柜状态、操作约束和分阶段自检。bench.mjs 处理拖放、触控与运行曲线，rig-view.mjs 管理固定机位的三维场景与投影。实物模型沿用 parts.mjs。

### 从源码构建

使用 Node.js 和 npm 执行以下命令。

```sh
npm ci
npm run build
npm test
```

网页输出到 `dist/`。浏览器回归需安装 Chrome 和 Playwright，可执行 `npm install --no-save --package-lock=false playwright` 后运行 `npm run verify`。该测试包含无头 Chrome、窄屏视口、触摸模拟、离线加载和 WebGL 降级检查。

在 Windows x64 上使用 PowerShell 7，运行 `./package.ps1` 只生成免安装 ZIP。运行 `./windows/build.ps1` 可在 `release/` 生成 MSI、ZIP 和 SHA-256 校验清单。脚本使用系统 .NET Framework 的 C# 编译器，首次构建会下载并核验 [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3537.50) 和 [WiX 3.14.1](https://github.com/wixtoolset/wix3/releases/tag/wix3141rtm)。安装包内附第三方许可和声明。

在未安装本程序、支持 WebView2 和 WebGL 2 的 Windows 测试账户中，可运行 `./windows/test-install.ps1`。它会实际安装刚构建的 MSI，检查文件与快捷方式，后台启动桌面程序并载入练习 C，最后卸载测试版本。运行 `./windows/test-install.ps1 -CustomPath` 可额外验证包含中文及空格的自定义位置，以及修复安装后路径是否保留。

管理员可在干净的 Windows 测试环境中运行 `./windows/test-install.ps1 -AllUsers` 进行全用户安装和卸载测试。构建时会运行更新模块的离线测试。运行 `./out/TestFeed.exe --live` 可检查线上正式版本、下载并校验 MSI，不会执行下载的文件。

发布时使用 `v主版本.次版本.修订号` 的正式标签，随版本上传 `ASC27-Hardware-Lab-版本-x64.msi`、免安装包和构建生成的 `SHA256SUMS.txt`。客户端优先读取 [GitHub 最新正式版接口](https://docs.github.com/en/rest/releases/releases#get-the-latest-release)，网络请求失败或限流时尝试读取本仓库最新正式版的校验清单。校验值用于检查文件完整性，安装包尚未做发布者签名。

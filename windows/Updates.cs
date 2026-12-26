using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;
using Microsoft.Web.WebView2.Core;

internal sealed partial class Lab {
    const string Preferences = @"HKEY_CURRENT_USER\Software\ASC27HardwareLab\Settings";
    static readonly Version Current = new Version(Assembly.GetExecutingAssembly().GetName().Version.ToString(3));
    readonly CancellationTokenSource closing = new CancellationTokenSource();
    bool automatic = true;
    bool busy;
    string updateState = "idle";
    UpdateFeed available;

    void BindUpdates(CoreWebView2 engine) {
        if (!testing) {
            try { automatic = (int)Registry.GetValue(Preferences,"CheckOnLaunch",1) != 0; }
            catch (Exception) { automatic = true; }
        }
        engine.WebMessageReceived += UpdateCommand;
        FormClosed += (s,e) => closing.Cancel();
    }
    void PublishUpdate() {
        if (closing.IsCancellationRequested || IsDisposed || view.IsDisposed) return;
        var status = new {
            channel = "lab-updates", current = Current.ToString(), autoCheck = automatic,
            state = updateState, latest = available==null ? "" : available.Version.ToString()
        };
        view.CoreWebView2.PostWebMessageAsJson(new JavaScriptSerializer().Serialize(status));
    }
    async Task InitialCheck() {
        PublishUpdate();
        if (testing) return;
        await Task.Delay(2500);
        if (!closing.IsCancellationRequested && automatic && updateState=="idle") await CheckForUpdates();
    }
    async void UpdateCommand(object sender,CoreWebView2WebMessageReceivedEventArgs e) {
        if (testing || e.Source!=Page || busy || closing.IsCancellationRequested) return;
        string command;
        try { command=e.TryGetWebMessageAsString(); }
        catch (ArgumentException) { return; }
        // Leave the WebView2 event before displaying any native dialog.
        await Task.Yield();
        if (busy || closing.IsCancellationRequested) return;
        switch (command) {
            case "lab.check": await CheckForUpdates(); break;
            case "lab.toggle":
                try {
                    Registry.SetValue(Preferences,"CheckOnLaunch",automatic ? 0 : 1,RegistryValueKind.DWord);
                    automatic=!automatic;
                } catch (Exception) {
                    MessageBox.Show(this,"无法保存检查偏好，请确认当前用户有写入权限。","软件更新");
                }
                PublishUpdate();
                break;
            case "lab.download":
                if (available!=null && available.Version>Current) await InstallUpdate(available);
                break;
        }
    }
    async Task CheckForUpdates() {
        if (busy) return;
        busy=true;
        available=null;
        updateState="checking";
        PublishUpdate();
        try {
            var release=await UpdateFeed.Latest(closing.Token);
            if (release.Version>Current) { available=release; updateState="available"; }
            else updateState="current";
        } catch (InvalidDataException) { updateState="unverified"; }
          catch (Exception) { updateState="offline"; }
        finally { busy=false; PublishUpdate(); }
    }
    async Task InstallUpdate(UpdateFeed release) {
        busy=true;
        updateState="downloading";
        PublishUpdate();
        string tempDir=null, file=null;
        bool launched=false;
        try {
            tempDir=Path.Combine(Path.GetTempPath(),"ASC27-"+Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(tempDir);
            file=Path.Combine(tempDir,release.FileName);
            await release.Download(file,closing.Token);
            if (closing.IsCancellationRequested) return;
            // Retain the Windows Internet zone marker when the file system supports it.
            try { File.WriteAllText(file+":Zone.Identifier","[ZoneTransfer]\r\nZoneId=3\r\nHostUrl="+release.DownloadUrl+"\r\n"); }
            catch (IOException) {} catch (NotSupportedException) {}
            updateState="verified";
            PublishUpdate();
            var choice=MessageBox.Show(this,
                "已从 GitHub 下载 v"+release.Version+" 并通过 SHA-256 校验。\n\n"+
                "现在关闭实验室并打开安装向导吗？请先保存当前方案。"+
                "原安装范围和目录会自动选中。为所有用户更新可能需要管理员权限。\n\n"+
                "安装包未做代码签名。选择“否”可继续训练。","软件更新",
                MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2);
            if (choice!=DialogResult.Yes) { updateState="available"; return; }
            using (var input=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read)) {
                release.Verify(input);
                if (closing.IsCancellationRequested) return;
                Process.Start(new ProcessStartInfo(file) {UseShellExecute=true, WorkingDirectory=tempDir});
                launched=true;
            }
            Close();
        } catch (InvalidDataException) { available=null; updateState="unverified"; }
          catch (Exception) { updateState="failed"; }
        finally {
            if (!launched && tempDir!=null) {
                try { if (file!=null) File.Delete(file); Directory.Delete(tempDir,false); } catch (Exception) {}
            }
            busy=false;
            if (!launched) PublishUpdate();
        }
    }
}

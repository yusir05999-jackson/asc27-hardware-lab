using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Reflection;
using System.Windows.Forms;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("ASC27 超算硬件实验室")]
[assembly: AssemblyProduct("ASC27 Hardware Lab")]
[assembly: AssemblyCompany("yusir05999-jackson")]
[assembly: AssemblyDescription("Offline training for server assembly, network cabling and cluster power budgeting")]

internal static class Entry {
    [STAThread]
    public static int Main(string[] args) {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool verify = Array.IndexOf(args, "--self-test") >= 0;
        try {
            using (Lab lab = new Lab(verify)) {
                Application.Run(lab);
                return lab.Result;
            }
        } catch (Exception) {
            if (!verify) Lab.OpenOffline();
            return 21;
        }
    }
}

internal sealed partial class Lab : Form {
    const string LabHost = "asc27-lab.example";
    const string Page = "https://asc27-lab.example/index.html";
    static readonly string LocalSite = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"web");
    static readonly string Offline = Path.Combine(LocalSite,"index.html");
    readonly WebView2 view = new WebView2();
    readonly bool testing;
    bool failed;
    public int Result { get; private set; }

    public Lab(bool test) {
        testing = test;
        Result = testing ? 11 : 0;
        Text = "ASC27 超算硬件实验室   v"+Current;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        Size area = Screen.PrimaryScreen.WorkingArea.Size;
        ClientSize = new Size(Math.Min(1440, area.Width - 60), Math.Min(900, area.Height - 78));
        MinimumSize = new Size(720,560);
        BackColor = Color.FromArgb(242,248,248);
        if (testing) { ShowInTaskbar = false; Opacity = 0; }
        else if (area.Width < 1500 || area.Height < 960) WindowState = FormWindowState.Maximized;
        view.Dock = DockStyle.Fill;
        Controls.Add(view);
        Shown += Init;
    }
    public static void OpenOffline() {
        try {
            if (File.Exists(Offline)) {
                Process.Start(new ProcessStartInfo(Offline){ UseShellExecute = true });
                return;
            }
        } catch (Exception) {}
        MessageBox.Show("无法打开实验室。请修复安装，或解压离线训练包后用浏览器打开 HTML。","ASC27");
    }
    void Fail(int code) {
        if (failed || IsDisposed) return;
        failed = true;
        Result = code;
        if (!testing) OpenOffline();
        Close();
    }
    async void Init(object sender, EventArgs args) {
        try {
            string dir = testing ? Path.Combine(Path.GetTempPath(),"ASC27-Lab-Checks") :
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ASC27HardwareLab");
            var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(dir,"WebView2"));
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            CoreWebView2 engine = view.CoreWebView2;
            engine.SetVirtualHostNameToFolderMapping(LabHost,LocalSite,CoreWebView2HostResourceAccessKind.Deny);
            engine.Settings.AreHostObjectsAllowed = false;
            engine.Settings.IsWebMessageEnabled = true;
            BindUpdates(engine);
            engine.Settings.IsStatusBarEnabled = false;
            engine.Settings.AreDefaultContextMenusEnabled = false;
            view.AllowExternalDrop = false;
            engine.NavigationStarting += (s,e) => {
                if (e.Uri != Page && !e.Uri.StartsWith(Page+"#", StringComparison.Ordinal)) e.Cancel = true;
            };
            engine.NewWindowRequested += (s,e) => {
                e.Handled = true;
                Uri uri;
                if (!testing && e.IsUserInitiated && Uri.TryCreate(e.Uri,UriKind.Absolute,out uri) &&
                    uri.Scheme == Uri.UriSchemeHttps && !uri.IsLoopback) {
                    try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri){UseShellExecute=true}); }
                    catch (Exception) { MessageBox.Show("请检查默认浏览器。","ASC27"); }
                }
            };
            engine.PermissionRequested += (s,e) => { e.State=CoreWebView2PermissionState.Deny; };
            engine.DownloadStarting += SaveJson;
            engine.NavigationCompleted += Ready;
            engine.Navigate(Page);
        } catch (Exception) { Fail(12); }
    }
    private async void SaveJson(object sender, CoreWebView2DownloadStartingEventArgs e) {
        var deferral = e.GetDeferral();
        try {
            e.Handled = true;
            e.Cancel = true;
            if (testing || !e.DownloadOperation.Uri.StartsWith("blob:https://"+LabHost+"/",StringComparison.Ordinal)) return;
            await Task.Yield();
            using (var choose = new SaveFileDialog()) {
                choose.Filter = "JSON 方案 (*.json)|*.json";
                choose.DefaultExt = "json";
                choose.FileName = Path.GetFileName(e.ResultFilePath);
                choose.OverwritePrompt = true;
                if (choose.ShowDialog(this)==DialogResult.OK &&
                    String.Equals(Path.GetExtension(choose.FileName),".json",StringComparison.OrdinalIgnoreCase)) {
                    e.ResultFilePath = choose.FileName;
                    e.Cancel = false;
                }
            }
        } catch (Exception) { e.Cancel = true; }
        finally { deferral.Complete(); }
    }
    private async void Ready(object sender,CoreWebView2NavigationCompletedEventArgs e) {
        if (!e.IsSuccess) { Fail(13); return; }
        await InitialCheck();
        if (!testing) return;
        try {
            await Task.Delay(500);
            var ready = await view.CoreWebView2.ExecuteScriptAsync(
                @"(function(){
                  const btn = key => document.querySelector('[data-act=""'+key+'""]').click();
                  if(!document.querySelector('#panel h1')) return 1;
                  btn('docs');
                  if(!document.querySelector('[data-act=""update:check""]')) return 4;
                  btn('close');
                  btn('training'); btn('try:c'); btn('exercise:c');
                  if(!document.body.classList.contains('inRig') || !document.querySelector('[data-r=power]')) return 2;
                  return document.querySelector('.rigWorld.flat') ? 3 : 0;
                })()");
            Result = ready=="0" ? 0 : (ready=="3" ? 14 : 15);
        } catch (Exception) { Result = 16; }
        Close();
    }
}

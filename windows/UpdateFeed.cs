using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

// The web page never supplies a path, checksum, version or network address.
internal sealed class UpdateFeed {
    internal const string Repository = "yusir05999-jackson/asc27-hardware-lab";
    const string Releases = "https://github.com/"+Repository+"/releases/";
    const string Api = "https://api.github.com/repos/"+Repository+"/releases/latest";
    const string Number = @"(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,4})";
    const int MaxInstaller = 64 * 1024 * 1024;
    internal readonly Version Version;
    internal readonly string Checksum;
    internal string FileName { get { return "ASC27-Hardware-Lab-"+Version+"-x64.msi"; } }
    internal string DownloadUrl { get { return Releases+"download/v"+Version+"/"+FileName; } }

    [DataContract] sealed class Release {
        [DataMember(IsRequired=true)] public string tag_name { get; set; }
        [DataMember(IsRequired=true)] public bool draft { get; set; }
        [DataMember(IsRequired=true)] public bool prerelease { get; set; }
        [DataMember(IsRequired=true)] public Asset[] assets { get; set; }
    }
    [DataContract] sealed class Asset {
        [DataMember] public string name { get; set; }
        [DataMember] public string state { get; set; }
        [DataMember] public string browser_download_url { get; set; }
        [DataMember] public string digest { get; set; }
    }
    UpdateFeed(string tag,string digest) {
        if (tag==null || !Regex.IsMatch(tag,@"\Av"+Number+@"\z") ||
            digest==null || !Regex.IsMatch(digest,@"\Asha256:[a-fA-F0-9]{64}\z"))
            throw new InvalidDataException();
        Version = new Version(tag.Substring(1));
        if (Version.Major>255 || Version.Minor>255 || Version.Build>65535) throw new InvalidDataException();
        Checksum = digest.Substring(7);
    }
    internal static UpdateFeed FromApi(byte[] data) {
        using (var input = new MemoryStream(data)) {
            var release = (Release)new DataContractJsonSerializer(typeof(Release)).ReadObject(input);
            if (release==null || release.draft || release.prerelease || release.assets==null)
                throw new InvalidDataException();
            UpdateFeed result = null;
            foreach (Asset asset in release.assets) {
                if (asset==null || asset.name==null || !asset.name.EndsWith("-x64.msi",StringComparison.Ordinal)) continue;
                var entry = new UpdateFeed(release.tag_name,asset.digest);
                if (result!=null || asset.state!="uploaded" || asset.name!=entry.FileName ||
                    asset.browser_download_url!=entry.DownloadUrl) throw new InvalidDataException();
                result=entry;
            }
            if (result==null) throw new InvalidDataException();
            return result;
        }
    }
    // Public GitHub API quotas are shared on campus networks. The fallback uses the
    // same repository's latest release checksum list, never another update source.
    internal static UpdateFeed FromList(string text) {
        var matches = Regex.Matches(text,@"(?m)^([a-fA-F0-9]{64})  ASC27-Hardware-Lab-("+Number+@")-x64\.msi\r?$");
        if (matches.Count!=1) throw new InvalidDataException();
        return new UpdateFeed("v"+matches[0].Groups[2].Value,"sha256:"+matches[0].Groups[1].Value);
    }
    static readonly HttpClient Client = MakeClient();
    static HttpClient MakeClient() {
        ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        var client = new HttpClient(new HttpClientHandler {AllowAutoRedirect=false, UseCookies=false});
        client.DefaultRequestHeaders.UserAgent.ParseAdd("ASC27-Hardware-Lab/1.1");
        return client;
    }
    internal static bool Allowed(Uri uri) {
        if (uri==null || !uri.IsAbsoluteUri || uri.Scheme!="https" || !uri.IsDefaultPort || uri.UserInfo.Length!=0) return false;
        return uri.AbsoluteUri==Api || uri.AbsoluteUri.StartsWith(Releases,StringComparison.Ordinal) ||
            uri.Host=="release-assets.githubusercontent.com" || uri.Host=="objects.githubusercontent.com";
    }
    static async Task Copy(string url, Stream dest, int max, CancellationToken stop) {
        Uri uri=new Uri(url);
        for (int hop=0; hop<5 && Allowed(uri); hop++) {
            using (var res=await Client.GetAsync(uri,HttpCompletionOption.ResponseHeadersRead,stop).ConfigureAwait(false)) {
                int status=(int)res.StatusCode;
                if (status>=300 && status<400 && res.Headers.Location!=null) {
                    uri=new Uri(uri,res.Headers.Location);
                    continue;
                }
                res.EnsureSuccessStatusCode();
                if (res.StatusCode!=HttpStatusCode.OK || res.Content.Headers.ContentLength>max)
                    throw new InvalidDataException();
                using (var stream=await res.Content.ReadAsStreamAsync().ConfigureAwait(false))
                using (stop.Register(res.Dispose)) {
                    byte[] buffer=new byte[32768];
                    int total=0, n;
                    while ((n=await stream.ReadAsync(buffer,0,buffer.Length,stop).ConfigureAwait(false))>0) {
                        total+=n;
                        if (total>max) throw new InvalidDataException();
                        await dest.WriteAsync(buffer,0,n,stop).ConfigureAwait(false);
                    }
                    if (total==0) throw new InvalidDataException();
                    return;
                }
            }
        }
        throw new InvalidDataException();
    }
    static async Task<byte[]> Metadata(string url,CancellationToken stop) {
        using (var data=new MemoryStream())
        using (var timeout=CancellationTokenSource.CreateLinkedTokenSource(stop)) {
            timeout.CancelAfter(12000);
            await Copy(url,data,1024*1024,timeout.Token).ConfigureAwait(false);
            return data.ToArray();
        }
    }
    internal static async Task<UpdateFeed> Latest(CancellationToken stop) {
        try {
            return FromApi(await Metadata(Api,stop).ConfigureAwait(false));
        } catch (HttpRequestException) {
            stop.ThrowIfCancellationRequested();
        } catch (OperationCanceledException) {
            stop.ThrowIfCancellationRequested();
        }
        return await LatestList(stop).ConfigureAwait(false);
    }
    internal static async Task<UpdateFeed> LatestList(CancellationToken stop) {
        byte[] list = await Metadata(Releases+"latest/download/SHA256SUMS.txt",stop).ConfigureAwait(false);
        return FromList(Encoding.UTF8.GetString(list));
    }
    internal void Verify(Stream input) {
        using (var hash=SHA256.Create()) {
            var value=BitConverter.ToString(hash.ComputeHash(input)).Replace("-","");
            if (!String.Equals(value,Checksum,StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException();
        }
    }
    internal async Task Download(string file,CancellationToken stop) {
        using (var timeout=CancellationTokenSource.CreateLinkedTokenSource(stop))
        using (var output=new FileStream(file,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None,32768,true)) {
            timeout.CancelAfter(120000);
            await Copy(DownloadUrl,output,MaxInstaller,timeout.Token).ConfigureAwait(false);
            output.Position=0;
            Verify(output);
        }
    }
}

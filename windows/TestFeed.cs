using System;
using System.IO;
using System.Text;
using System.Threading;

class TestFeed {
    const string Hash = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
    const string FileName = "ASC27-Hardware-Lab-1.10.2-x64.msi";
    static UpdateFeed Parse(string json) { return UpdateFeed.FromApi(Encoding.UTF8.GetBytes(json)); }
    static void Require(bool test) { if(!test) throw new Exception("Unexpected update result"); }
    static void Reject(Action run) {
        try { run(); } catch(InvalidDataException) { return; }
        throw new Exception("Unexpected update approval");
    }
    static void Main(string[] args) {
        string info="{\"tag_name\":\"v1.10.2\",\"draft\":false,\"prerelease\":false,\"assets\":[{\"name\":\""+
            FileName+"\",\"state\":\"uploaded\",\"digest\":\"sha256:"+Hash+"\",\"browser_download_url\":\"https://github.com/"+
            UpdateFeed.Repository+"/releases/download/v1.10.2/"+FileName+"\"}]}";
        var entry=Parse(info);
        Require(entry.Version>new Version(1,9,9) && !(entry.Version>new Version(1,10,2)));
        Require(!(entry.Version>new Version(2,0,0)));
        Require(UpdateFeed.FromList(Hash+"  "+FileName+"\r\n").Version==entry.Version);
        Reject(delegate { Parse(info.Replace("false","true")); });
        Reject(delegate { Parse(info.Replace("v1.10.2","v1.10.2-rc1")); });
        Reject(delegate { Parse(info.Replace("github.com/","github.com.example.org/")); });
        Reject(delegate { Parse(info.Replace(Hash,"abc")); });
        Reject(delegate { Parse(info.Replace("uploaded","pending")); });
        Reject(delegate { UpdateFeed.FromList("garbage"); });
        Require(!UpdateFeed.Allowed(new Uri("file:///C:/untrusted.msi")));
        Require(!UpdateFeed.Allowed(new Uri("http://github.com/"+UpdateFeed.Repository+"/releases/")));
        Require(!UpdateFeed.Allowed(new Uri("https://github.com/another/repo/releases/")));
        entry.Verify(new MemoryStream(Encoding.ASCII.GetBytes("abc")));
        Reject(delegate { entry.Verify(new MemoryStream(Encoding.ASCII.GetBytes("abcd"))); });
        Console.WriteLine("Passed: stable versions, version ordering, repository, redirects, digests and tampering.");
        if (Array.IndexOf(args,"--live")<0) return;
        var token=CancellationToken.None;
        var latest=UpdateFeed.Latest(token).GetAwaiter().GetResult();
        var list=UpdateFeed.LatestList(token).GetAwaiter().GetResult();
        Require(latest.Version==list.Version && latest.Checksum==list.Checksum);
        string path=Path.Combine("out","check",Guid.NewGuid().ToString("N")+"-"+latest.FileName);
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        latest.Download(path,token).GetAwaiter().GetResult();
        Console.WriteLine("Live update check and verified download OK: v"+latest.Version+" "+latest.Checksum);
    }
}

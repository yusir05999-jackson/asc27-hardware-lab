using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Drawing.Imaging;
using System.Collections.Generic;

class Artwork {
    static Color C(string rgb) {return ColorTranslator.FromHtml("#"+rgb);}
    static void Logo(Graphics g,int x,int y,int size) {
        var state=g.Save();g.SmoothingMode=SmoothingMode.AntiAlias;
        g.TranslateTransform(x,y);g.ScaleTransform(size/100f,size/100f);
        using(var brush=new SolidBrush(C("FAFCFC"))){
            using(var path=new GraphicsPath()){
                path.AddArc(1,1,38,38,180,90);path.AddArc(61,1,38,38,270,90);
                path.AddArc(61,61,38,38,0,90);path.AddArc(1,61,38,38,90,90);
                path.CloseFigure();g.FillPath(brush,path);
            }
            for(int i=1;i>=0;i--){
                int t=39+18*i;
                brush.Color=C(i==1?"133844":"008579");
                g.FillPolygon(brush,new[]{new Point(14,t),new Point(50,t+19),new Point(86,t),
                   new Point(86,t+12),new Point(50,t+31),new Point(14,t+12)});
            }
            brush.Color=C("0DB399");
            g.FillPolygon(brush,new[]{new Point(14,31),new Point(50,12),new Point(86,31),new Point(50,50)});
            brush.Color=Color.White;
            g.FillPolygon(brush,new[]{new Point(35,31),new Point(50,23),new Point(65,31),new Point(50,39)});
        }
        g.Restore(state);
    }
    static void Main(){
        int[] sizes={16,20,24,32,40,48,64,128,256};
        List<byte[]> pngs=new List<byte[]>();
        using(var w=new BinaryWriter(File.Create("out/Lab.ico"))){
            w.Write((short)0);w.Write((short)1);w.Write((short)sizes.Length);
            int offset=6+16*sizes.Length;
            foreach(int s in sizes){
                using(var b=new Bitmap(s,s))using(var g=Graphics.FromImage(b))using(var m=new MemoryStream()){
                    Logo(g,0,0,s);b.Save(m,ImageFormat.Png);byte[] png=m.ToArray();pngs.Add(png);
                    w.Write((byte)s);w.Write((byte)s);w.Write((short)0);w.Write((short)1);w.Write((short)32);
                    w.Write(png.Length);w.Write(offset);offset+=png.Length;
                }
            }
            foreach(var png in pngs)w.Write(png);
        }
        using(var b=new Bitmap(1110,228,PixelFormat.Format24bppRgb))using(var g=Graphics.FromImage(b)){
            g.Clear(C("11313B"));Logo(g,62,45,137);
            using(var font=new Font("Segoe UI",72,FontStyle.Bold,GraphicsUnit.Pixel))
              g.DrawString("ASC27",font,Brushes.White,224,37);
            using(var font=new Font("Segoe UI",29,FontStyle.Regular,GraphicsUnit.Pixel))
            using(var brush=new SolidBrush(C("88DECE")))
              g.DrawString("HARDWARE   LAB",font,brush,231,131);
            for(int i=0;i<4;i++){
                int y=29+i*45;
                using(var pen=new Pen(C("46737A"),3)){
                    g.DrawRectangle(pen,680,y,356,35);
                    for(int k=0;k<12;k++)g.DrawLine(pen,698+13*k,y+10,698+13*k,y+25);
                }
                using(var dot=new SolidBrush(C("41D5B7")))g.FillEllipse(dot,994,y+12,11,11);
            }
            b.Save("out/Welcome.bmp",ImageFormat.Bmp);
        }
    }
}

using System;
using System.IO;
using System.Windows.Forms;
using System.Diagnostics;
using System.Globalization;
class Thinkle : Form {
    Process server;
    bool nl=CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="nl";
    string T(string en,string dutch){return nl?dutch:en;}
    void Add(string title,int y,EventHandler click){
        var b=new Button{Text=title,Left=36,Top=y,Width=310,Height=34};
        b.Click+=click;
        Controls.Add(b);
    }
    Thinkle(){
        Text="Thinkle";
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        ClientSize=new System.Drawing.Size(382,220);
        FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=false;
        Controls.Add(new Label{Text=T("Keep this window open while you play.","Laat dit venster open tijdens het spelen."),AutoSize=true,Top=22,Left=36});
        Add("Open Thinkle",55,delegate{Process.Start("http://127.0.0.1:5067/welcome");});
        Add(T("Show parent key file","Toon ouderbestand"),104,delegate{
            var key=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),".thinkle.sqlite.parent");
            Process.Start("explorer.exe","/select,\""+key+"\"");
        });
        Add(T("Quit","Afsluiten"),153,delegate{Close();});
        Shown+=delegate{
            string folder=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"game");
            server=new Process();
            server.StartInfo=new ProcessStartInfo(Path.Combine(folder,"node.exe"),"start.mjs"){WorkingDirectory=folder,UseShellExecute=false,CreateNoWindow=true};
            server.EnableRaisingEvents=true;
            server.SynchronizingObject=this;
            server.Exited+=delegate{if(!IsDisposed&&server.ExitCode!=0){MessageBox.Show(T("Check whether Thinkle is already running on port 5067.","Controleer of Thinkle al draait op poort 5067."));Close();}};
            server.Start();
        };
        FormClosing+=delegate{if(server!=null&&!server.HasExited){server.EnableRaisingEvents=false;server.Kill();}};
    }
    [STAThread] static void Main(){Application.EnableVisualStyles();Application.Run(new Thinkle());}
}

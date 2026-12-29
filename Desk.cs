using System;
using System.IO;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly: AssemblyTitle("一键续牌助手")]
[assembly: AssemblyVersion("3.2.0.0")]
static class Boot {
 public static string root;
 public static bool test;
 public static byte[] Bytes(string name){
  using(Stream s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
  using(var m=new MemoryStream()){s.CopyTo(m);return m.ToArray();}
 }
 public static string Read(string n){return Encoding.UTF8.GetString(Bytes(n)).TrimStart('\ufeff');}
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 [STAThread] static void Main(string[] args){
  test=args.Length==1 && args[0]=="--offline-test";
  root=test?Path.Combine(Environment.CurrentDirectory,"smoke"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"BadgeHelperDesk");
  try{
   Directory.CreateDirectory(root);
   using(var mutex=new System.Threading.Mutex(false,test?"BadgeDeskSelfTest":"BadgeHelperDesk_3")){
    bool acquired;try{acquired=mutex.WaitOne(0);}catch(System.Threading.AbandonedMutexException){acquired=true;} if(!acquired){MessageBox.Show("助手已打开，请切换到已有窗口。");return;}
    AppDomain.CurrentDomain.AssemblyResolve+=(sender,e)=>{
     string k=new AssemblyName(e.Name).Name;
     if(k=="Microsoft.Web.WebView2.Core"||k=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(Bytes(k));
     return null;
    };
    SetProcessDPIAware(); Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
    try{Launch();}finally{mutex.ReleaseMutex();}
   }
  }catch(Exception ex){Fail(ex);}
 }
 static void Launch(){Application.Run(new Desk());}
 public static void Fail(Exception e){
  if(test)File.WriteAllText(Path.Combine(root,"error.txt"),e.ToString());
  else MessageBox.Show("启动失败，请检查 Microsoft Edge WebView2 运行时。\n"+e.Message,"一键续牌助手");
 }
}
class Desk:Form{
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly WebView2 ui=new WebView2{Dock=DockStyle.Fill};
 CoreWebView2Environment env;
 readonly Dictionary<string,TaskView> jobs=new Dictionary<string,TaskView>();
 string prefs=Path.Combine(Boot.root,"rooms-v2.txt");
 string engine=Boot.Read("engine");
 bool running;
 class TaskView{
  public string site,room,id,approval,summary;
  public WebView2 view;
  public bool started;
 }
 static string NameOf(string s){return s=="hy"?"虎牙":"斗鱼";}
 static string Origin(string s){return s=="hy"?"https://www.huya.com":"https://www.douyu.com";}
 static bool Room(string s){return s!=null && Regex.IsMatch(s,@"\A[1-9][0-9]{0,14}\z");}
 public Desk(){
  Text="一键续牌助手";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  StartPosition=FormStartPosition.CenterScreen; BackColor=Color.FromArgb(245,247,250);
  float scale;using(Graphics g=CreateGraphics())scale=g.DpiX/96f;
  var screen=Screen.PrimaryScreen.WorkingArea;
  ClientSize=new Size(Math.Min((int)(830*scale),screen.Width-50), Math.Min((int)(725*scale),screen.Height-60));
  MinimumSize=new Size(Math.Min(620,screen.Width),Math.Min(490,screen.Height));
  Controls.Add(ui);
  Shown+=async delegate{
   try{
    if(Boot.test){var timer=new Timer{Interval=12000};timer.Tick+=delegate{timer.Stop();Close();};timer.Start();} string folder=Path.Combine(Boot.root,"sdk-2365");
    Directory.CreateDirectory(folder);
    string loader=Path.Combine(folder,"WebView2Loader.dll");
    byte[] dll=Boot.Bytes("loader");
    if(!File.Exists(loader)||!System.Linq.Enumerable.SequenceEqual(dll,File.ReadAllBytes(loader)))File.WriteAllBytes(loader,dll);
    CoreWebView2Environment.SetLoaderDllFolderPath(folder);
    env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Boot.root,"WebData"));
    await ui.EnsureCoreWebView2Async(env);
    var core=ui.CoreWebView2;
    core.Settings.AreDefaultContextMenusEnabled=false;
    core.Settings.AreDevToolsEnabled=false;core.Settings.AreBrowserAcceleratorKeysEnabled=false;
    core.NewWindowRequested+=(s,e)=>e.Handled=true;
    core.NavigationCompleted+=async (s,e)=>{core.NavigationStarting+=(sender,args)=>args.Cancel=true; if(Boot.test){await Task.Delay(1100); File.AppendAllText(Path.Combine(Boot.root,"trace.txt")," Loaded "+e.IsSuccess+" "+core.Source.Substring(0,Math.Min(60,core.Source.Length))+" "+await core.ExecuteScriptAsync("document.body.innerText.slice(0,150)"));}};
    core.WebMessageReceived+=Message;
    core.NavigateToString(Boot.Read("ui"));
   }catch(Exception ex){Boot.Fail(ex);Close();}
  };
  FormClosing+=(s,e)=>{if(running&&!ConfirmStop())e.Cancel=true;else Stop();};
 }
 bool ConfirmStop(){return MessageBox.Show(this,"停止后不会再发起新的送礼。已提交的礼物无法撤回。","停止任务？",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)==DialogResult.Yes;}
 void Tell(string type,string site="",string text=""){
  if(!IsDisposed&&ui.CoreWebView2!=null)ui.CoreWebView2.PostWebMessageAsJson(json.Serialize(new{type,site,text}));
 }
 void Stop(){
  var list=new List<TaskView>(jobs.Values); jobs.Clear();running=false;
  foreach(var t in list)t.view.Dispose();
 }
 bool Alive(TaskView t){return jobs.ContainsKey(t.site)&&jobs[t.site]==t;}
 void Finish(TaskView t,string status,string msg){
  if(!Alive(t))return;
  Tell(status,t.site,msg); jobs.Remove(t.site);
  BeginInvoke(new Action(()=>t.view.Dispose()));
  if(!running&&jobs.Count>0){var pending=new List<TaskView>(jobs.Values); jobs.Clear(); BeginInvoke(new Action(()=>pending.ForEach(x=>x.view.Dispose())));Tell("log","","预检未通过，本次未送礼。");}
  if(jobs.Count==0){running=false;Tell("idle");}
 }
 async void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
  if(Boot.test)File.AppendAllText(Path.Combine(Boot.root,"trace.txt")," message "+e.Source.Substring(0,Math.Min(60,e.Source.Length))); if(e.Source!="about:blank")return;
  try{
   string[] a=e.TryGetWebMessageAsString().Split('|'); await Task.Yield();
   if(a[0]=="init"){
    string[] p=File.Exists(prefs)?File.ReadAllLines(prefs):new[]{"",""};
    Tell("init","",p.Length==2 ? (Room(p[0])?p[0]:"")+"|"+(Room(p[1])?p[1]:"") : "|");
    await RefreshAccounts();
    if(Boot.test){await Task.Delay(1300);await Smoke();}
    return;
   }
   if(Boot.test)return;
   if(a[0]=="stop"){
    if(!running||ConfirmStop()){Stop();Tell("idle","","已停止任务。");}return;
   }
   if(a[0]=="approve"&&!running&&jobs.Count>0){
    foreach(var t in jobs.Values)if(t.summary==null)return;
    running=true;
    foreach(var t in jobs.Values){Tell("working",t.site,"开始执行");t.view.CoreWebView2.PostWebMessageAsString(t.approval);}
    return;
   }
   if(jobs.Count!=0)return;
   if(a[0]=="refresh"){await RefreshAccounts(true);return;}
   if(a[0]=="license"){MessageBox.Show(this,Boot.Read("license"),"WebView2 · 许可声明");return;}
   if(a[0]=="login"&&(a[1]=="hy"||a[1]=="dy")){await Login(a[1]);return;}
   if(a[0]=="save"||a[0]=="run"){
    if((a[1]!=""&&!Room(a[1]))||(a[2]!=""&&!Room(a[2])))
     throw new Exception("房间号须为 1 至 15 位正整数。");
    if(a[0]=="run"){
     if(a[3]!="dy"&&!Room(a[1]))throw new Exception("请填写虎牙房间号。");
     if(a[3]!="hy"&&!Room(a[2]))throw new Exception("请填写斗鱼房间号。");
    }
    File.WriteAllLines(prefs,new[]{a[1],a[2]});
    if(a[0]=="save"){Tell("log","","已保存房间号 · 虎牙 "+(a[1]==""?"未设置":a[1])+" / 斗鱼 "+(a[2]==""?"未设置":a[2]));return;}
    if(!Regex.IsMatch(a[3],"^(hy|dy|both)$")||!Regex.IsMatch(a[4],"^(all|basic|off)$")||!Regex.IsMatch(a[5],"^(only|renew)$"))throw new Exception("模式无效");
    foreach(string site in new[]{"hy","dy"})if(a[3]=="both"||a[3]==site){
     jobs.Add(site,new TaskView{site=site,room=site=="hy"?a[1]:a[2],id=Guid.NewGuid().ToString("N"),approval=Guid.NewGuid().ToString("N"),view=new WebView2{Visible=false,Size= new Size(1200,800)}});
    }
    foreach(var t in new List<TaskView>(jobs.Values))StartJob(t,a[4],a[5]=="only");
   }
  }catch(Exception ex){Stop();Tell("idle","","操作失败 · "+ex.Message);}
 }
 readonly Dictionary<string,int> checks=new Dictionary<string,int>{{"hy",0},{"dy",0}};
 string AccountUrl(string site){return Boot.test?"https://"+site+".invalid/":Origin(site)+"/";}
 async Task<string> ReadAccount(string site){
  try{
   var cookies=await ui.CoreWebView2.CookieManager.GetCookiesAsync(AccountUrl(site));
   var keys=site=="hy"?new[]{"udb_uid","yyuid"}:new[]{"acf_uid"};
   foreach(string key in keys)foreach(var token in cookies){
    if(token.Name==key&&Regex.IsMatch(token.Value,@"^[1-9][0-9]{0,19}$"))return token.Value;
   }
   return "";
  }catch{return "?";}
 }
 static string AccountText(string uid){
  return uid=="?"?"检测失败，请刷新":uid==""?"未检测到登录账号":"已登录  ·  UID "+uid;
 }
 async Task RefreshAccount(string site,bool report=false,Label banner=null){
  int rev=++checks[site];
  string uid=await ReadAccount(site);
  if(IsDisposed||Disposing||rev!=checks[site])return;
  bool ok=uid!=""&&uid!="?";
  Tell("account",site,uid);
  if(banner!=null&&!banner.IsDisposed){
   banner.Text="  "+NameOf(site)+"    "+AccountText(uid)+(ok?"    请核对账号，确认后可返回助手。":"    请在下方网页完成登录。");
   banner.ForeColor=ok?Color.FromArgb(6,112,78):Color.FromArgb(134,78,18);
   banner.BackColor=ok?Color.FromArgb(228,249,240):Color.FromArgb(255,247,229);
  }
  if(report)Tell("log",site,AccountText(uid));
 }
 Task RefreshAccounts(bool report=false){return Task.WhenAll(RefreshAccount("hy",report),RefreshAccount("dy",report));}
 async Task Login(string site){
  using(var f=new Form{Text=NameOf(site)+"登录   ·   登录完成后关闭此窗口",StartPosition=FormStartPosition.CenterParent,Size=new Size(1160,800),Icon=Icon}){
   var b=new WebView2{Dock=DockStyle.Fill};f.Controls.Add(b);
   var top=new Panel{Dock=DockStyle.Top,Height=52,BackColor=Color.White};
   var banner=new Label{Dock=DockStyle.Fill,Text="  正在检测登录状态…",TextAlign=ContentAlignment.MiddleLeft,Font=new Font("Microsoft YaHei UI",10,FontStyle.Bold),AutoEllipsis=true};
   var back=new Button{Text="返回助手",Dock=DockStyle.Right,Width=128,Font=new Font("Microsoft YaHei UI",10),BackColor=Color.FromArgb(49,89,221),ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
   back.Click+=(s,e)=>f.Close();
   top.Controls.Add(banner);top.Controls.Add(back);f.Controls.Add(top);
   using(var poll=new Timer{Interval=1200}){
   poll.Tick+=async delegate{
    poll.Stop();
    await RefreshAccount(site,false,banner);
    if(!f.IsDisposed&&f.Visible)poll.Start();
   };
   f.Shown+=async delegate{
    poll.Start();
    try{
     await b.EnsureCoreWebView2Async(env);if(f.IsDisposed)return;
     var c=b.CoreWebView2;c.Settings.IsPasswordAutosaveEnabled=false;c.Settings.IsWebMessageEnabled=false;
     c.NewWindowRequested+=(s,e)=>{e.Handled=true;if(e.Uri.StartsWith("https://"))c.Navigate(e.Uri);};
     c.SourceChanged+=(s,e)=>f.Text=NameOf(site)+"登录   ·   "+new Uri(c.Source).Host+"   ·   登录完成后关闭此窗口";
     c.Navigate(Origin(site)+"/");
    }catch(Exception ex){if(!f.IsDisposed){MessageBox.Show(ex.Message);f.Close();}}
   };
   f.ShowDialog(this);poll.Stop();
   }
   await Task.Delay(350);if(!IsDisposed)await RefreshAccount(site,true);
  }
 }
 async void StartJob(TaskView t,string scope,bool only){
  try{
   Tell("checking",t.site,"正在核对账号和库存…");
   Controls.Add(t.view);t.view.CreateControl();
   var handle=t.view.Handle;
   await t.view.EnsureCoreWebView2Async(env);if(!Alive(t))return;
   var c=t.view.CoreWebView2;c.IsMuted=true;c.Settings.AreDefaultScriptDialogsEnabled=false;
   c.NewWindowRequested+=(s,e)=>e.Handled=true;
   c.DownloadStarting+=(s,e)=>e.Cancel=true;
   c.ProcessFailed+=(s,e)=>{if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited)Finish(t,"error","网页进程退出，请核对送礼记录。");};
   c.NavigationStarting+=(s,e)=>{if(t.started&&!e.IsRedirected){e.Cancel=true;Finish(t,"error","直播间发生跳转，任务中止。");}};
   c.WebMessageReceived+=(s,e)=>{
    if(!Alive(t)||!e.Source.StartsWith(Origin(t.site)+"/",StringComparison.Ordinal))return;
    try{
     var d=json.Deserialize<Dictionary<string,string>>(e.TryGetWebMessageAsString());
     if(d["id"]!=t.id)return;
     string k=d["kind"],m=d["text"];
     if(k=="ready"&&!running&&t.summary==null){
      t.summary=m;Tell("ready",t.site,m);
      foreach(var j in jobs.Values)if(j.summary==null)return;
      Tell("confirm");
     }else if(k=="log")Tell("log",t.site,m);
     else if(k=="error"||k=="done")Finish(t,k,m);
    }catch{}
   };
   c.DOMContentLoaded+=async (s,e)=>{
    if(!Alive(t)||t.started)return;
    t.started=true;
    try{
     if(!c.Source.StartsWith(Origin(t.site)+"/",StringComparison.Ordinal))throw new Exception("未进入官方直播间，请检查登录和房间号。");
     var p=new{t.site,t.room,t.id,t.approval,scope,only,
      sequenceKey=t.site=="hy"?Environment.GetEnvironmentVariable("HUYA_SEQUENCE_APPKEY"):null,
      giftKey=t.site=="hy"?Environment.GetEnvironmentVariable("HUYA_GIFT_APPKEY"):null};
     string r=await c.ExecuteScriptAsync("(()=>{const job="+json.Serialize(p)+";return "+engine+";})()");
     if(r!="true")Finish(t,"error","网页未能加载助手，请重新登录后重试。");
    }catch(Exception ex){Finish(t,"error",ex.Message);}
   };
   c.Navigate(Origin(t.site)+"/"+t.room);
   await Task.Delay(75000);
   if(Alive(t)&&t.summary==null)Finish(t,"error","预检超时，请检查网络后重试。");
  }catch(Exception ex){Finish(t,"error",ex.Message);}
 }
 async Task Smoke(){
  await Task.Delay(650);
  var c=ui.CoreWebView2;
  var cm=c.CookieManager;
  string result=Path.Combine(Boot.root,"accounts.txt");
  var hy=cm.CreateCookie("udb_uid","12345678","hy.invalid","/");
  var dy=cm.CreateCookie("acf_uid","87654321","dy.invalid","/");
  cm.DeleteCookies("udb_uid",AccountUrl("hy"));cm.DeleteCookies("acf_uid",AccountUrl("dy"));
  await RefreshAccounts();await Task.Delay(150);
  string query="['hy','dy'].map(x=>document.getElementById('acct'+x).innerText).join('|')";
  File.WriteAllText(result,await c.ExecuteScriptAsync(query));
  cm.AddOrUpdateCookie(hy);cm.AddOrUpdateCookie(dy);
  await RefreshAccounts(true);await Task.Delay(200);
  File.AppendAllText(result,await c.ExecuteScriptAsync(query));
  File.WriteAllText(Path.Combine(Boot.root,"state.txt"),await c.ExecuteScriptAsync("document.body.innerText+'|'+document.querySelector('input').value"));
  using(var stream=File.Create(Path.Combine(Boot.root,"ui.png")))await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
  hy.Value="99998888";cm.AddOrUpdateCookie(hy);cm.DeleteCookies("acf_uid",AccountUrl("dy"));await Task.Delay(350);
  await RefreshAccounts();await Task.Delay(150);
  File.AppendAllText(result,await c.ExecuteScriptAsync(query));
  cm.DeleteCookies("udb_uid",AccountUrl("hy"));
  await c.ExecuteScriptAsync("document.querySelector('input').value='abc';document.getElementById('save').click()");
  File.AppendAllText(Path.Combine(Boot.root,"state.txt"),await c.ExecuteScriptAsync("document.querySelector('input').validationMessage"));
  Close();
 }
}

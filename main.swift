import AVFoundation
import UniformTypeIdentifiers
import Cocoa
import WebKit
import CryptoKit

let fm = FileManager.default
let bundle = Bundle.main.resourceURL!
let uiDir = bundle.appendingPathComponent("Studio")
let demoDir = bundle.appendingPathComponent("Terrain")
let landing = demoDir.appendingPathComponent("index.html")
let demoURL = "beanie://terrain"
let collection=demoDir.appendingPathComponent("collection.html")
let editorWorld = WKContentWorld.world(name: "Beanie editor")
func js(_ obj:Any)->String {
 guard let data=try? JSONSerialization.data(withJSONObject: obj,options:[.fragmentsAllowed,.withoutEscapingSlashes]) else{return "null"}
 return String(data:data,encoding:.utf8) ?? "null"
}
func webURL(_ str:String)->URL? {
 let input=str.trimmingCharacters(in:.whitespacesAndNewlines)
 if input==demoURL+"/collection"{return collection}
 if input==demoURL || input=="whitehat://terrain"{return landing}
 let s=input.contains("://") ? input : "https://"+input
 guard let url=URL(string:s),["https","http"].contains(url.scheme?.lowercased() ?? ""),url.host != nil,url.user==nil,url.password==nil else{return nil}
 return url
}
final class Beanie: NSObject,NSApplicationDelegate,WKScriptMessageHandler,WKNavigationDelegate,WKUIDelegate,NSWindowDelegate {
 var window:NSWindow!
 var shell:WKWebView!
 var site:WKWebView!
 var watching:[NSKeyValueObservation]=[]
 var agentSource = ""
 var rect=NSRect.zero
 var logicalWidth:CGFloat=0
 var cover=false
 var busy=false
 var unreadable=false
 let writer=DispatchQueue(label:"Beanie.save",qos:.utility)
 var ready=false
 var generation=0
 var storage:URL {fm.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("Whitehat Browser",isDirectory:true)}
 func applicationDidFinishLaunching(_ note:Notification) {
  let screen=NSScreen.main?.visibleFrame ?? NSRect(x:0,y:0,width:1440,height:940)
  window=NSWindow(contentRect:NSRect(x:0,y:0,width:min(1540,screen.width-36),height:min(990,screen.height-58)),styleMask:[.titled,.resizable,.closable,.miniaturizable,.fullSizeContentView],backing:.buffered,defer:false)
  window.titlebarAppearsTransparent=true;window.titleVisibility = .hidden;window.title="Beanie"
  window.minSize=NSSize(width:965,height:620);window.center();window.delegate=self
  let config=WKWebViewConfiguration()
  config.userContentController.add(self,name:"studio")
  config.websiteDataStore = .nonPersistent()
  shell=WKWebView(frame:window.contentView!.bounds,configuration:config)
  shell.autoresizingMask=[.width,.height];shell.navigationDelegate=self
  window.contentView!.addSubview(shell)
  agentSource=["rules.js","editor.js"].compactMap{try? String(contentsOf:uiDir.appendingPathComponent($0),encoding:.utf8)}.joined(separator:"\n;\n")
  let content=WKWebViewConfiguration()
  content.userContentController.add(self,contentWorld:editorWorld,name:"editor")
  content.userContentController.addUserScript(WKUserScript(source:agentSource,injectionTime:.atDocumentEnd,forMainFrameOnly:true,in:editorWorld))
  site=WKWebView(frame:NSRect(x:0,y:0,width:870,height:701),configuration:content)
  site.uiDelegate=self;site.navigationDelegate=self;site.allowsBackForwardNavigationGestures=true;site.allowsMagnification=false
  site.wantsLayer=true;site.layer?.cornerRadius=9;site.layer?.masksToBounds=true;site.isHidden=true
  window.contentView!.addSubview(site)
  watching=[site.observe(\.url,options:.new){[weak self] _,_ in self?.state()},site.observe(\.estimatedProgress,options:.new){[weak self] _,_ in self?.state()},site.observe(\.isLoading,options:.new){[weak self] _,_ in self?.state()}]
  buildMenu()
  shell.loadFileURL(uiDir.appendingPathComponent("index.html"),allowingReadAccessTo:uiDir)
  window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)
 }
 func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
 func addMenu(_ name:String,_ items:[(String,String,String)]) {
  let menu=NSMenu(title:name),top=NSMenuItem();top.submenu=menu;NSApp.mainMenu!.addItem(top)
  for (title,key,sel) in items{
   if title=="-"{menu.addItem(.separator());continue}
   let cmd=sel=="cmd" ? #selector(shortcut(_:)) : NSSelectorFromString(sel)
   let item=menu.addItem(withTitle:title,action:cmd,keyEquivalent:key.lowercased())
   item.keyEquivalentModifierMask=key==key.lowercased() ? .command : [.command,.shift]
   if sel=="cmd"{item.target=self}
  }
 }
 func buildMenu(){
  NSApp.mainMenu=NSMenu()
  addMenu("Beanie",[("About Beanie","","orderFrontStandardAboutPanel:"),("Hide Beanie","h","hide:"),("Quit Beanie","q","terminate:")])
  addMenu("File",[("New audit","n","cmd"),("Export package","E","cmd"),("Close","w","performClose:")])
  addMenu("Edit",[("Undo","z","cmd"),("Redo","Z","cmd"),("-","",""),("Cut","x","cut:"),("Copy","c","copy:"),("Paste","v","paste:"),("Select All","a","selectAll:")])
  addMenu("View",[("Browse","1","cmd"),("Design","2","cmd"),("Comment","3","cmd"),("Design system","4","cmd"),("Quick note","C","cmd"),("Compare","\\","cmd"),("Layers","L","cmd"),("Enter Full Screen","F","toggleFullScreen:")])
  addMenu("Go",[("Open Location","l","cmd"),("Back","[","cmd"),("Forward","]","cmd"),("Reload","r","cmd"),("Demo","D","cmd")])
 }
 @objc func shortcut(_ sender:NSMenuItem){
  switch sender.title{
  case "Open Location":window.makeFirstResponder(shell);emit(["kind":"command","action":sender.title])
  case "Quick note":emit(["kind":"command","action":"Quick note"])
  case "Back":site.goBack()
  case "Forward":site.goForward()
  case "Reload":site.reload()
  case "Demo":navigate(demoURL)
  case "Undo","Redo":
   let target = window.firstResponder===shell ? shell! : site!
   let world = target===shell ? WKContentWorld.page : editorWorld
   let action=sender.title
   target.evaluateJavaScript("document.activeElement?.matches('input,textarea,[contenteditable=true]') || !!globalThis.beanieTyping?.()",in:nil,in:world){res in
    if case .success(let value)=res,value as? Bool==true{
     if action=="Undo"{target.undoManager?.undo()}else{target.undoManager?.redo()}
    }else{self.emit(["kind":"command","action":action])}
   }
  default:emit(["kind":"command","action":sender.title])
  }
 }
 enum AudioState{case idle,requesting,recording}
 var audioState:AudioState = .idle
 var recorder:AVAudioRecorder?
 var levelTimer:Timer?
 var connections:URL {storage.appendingPathComponent("Connections",isDirectory:true)}
 func voice(_ action:String){
  if action=="record" {
   guard audioState == .idle else{return}
   audioState = .requesting
   AVCaptureDevice.requestAccess(for:.audio){ok in DispatchQueue.main.async{
    guard self.audioState == .requesting else{return}
    if ok{self.beginRecording()}else{self.audioState = .idle;self.emit(["kind":"voiceError","text":"Microphone unavailable. Allow microphone access for Beanie in System Settings or attach a file."])}
   }}
   return
  }
  audioState = .idle;levelTimer?.invalidate();levelTimer=nil
  guard let r=recorder else{return};let time=r.currentTime
  r.stop();recorder=nil;defer{try? fm.removeItem(at:r.url)}
  if action=="stop",time>0.2,let audio=try? Data(contentsOf:r.url){
   emit(["kind":"voice","audio":"data:audio/mp4;base64,"+audio.base64EncodedString()])
  }else if action=="stop"{emit(["kind":"voiceError","text":"The recording was too short. Try again."])}
 }
 func beginRecording(){
  let url=fm.temporaryDirectory.appendingPathComponent("beanie-"+UUID().uuidString+".m4a")
  do{
   let r=try AVAudioRecorder(url:url,settings:[AVFormatIDKey:kAudioFormatMPEG4AAC,AVSampleRateKey:44100,AVNumberOfChannelsKey:1,AVEncoderBitRateKey:64000])
   r.isMeteringEnabled=true
   if !r.record(){throw CocoaError(.fileWriteUnknown)}
   recorder=r;audioState = .recording
   levelTimer=Timer.scheduledTimer(withTimeInterval:0.1,repeats:true){[weak self] _ in
    guard let me=self,let rec=me.recorder else{return}
    rec.updateMeters();me.emit(["kind":"level","level":max(0,min(1,(rec.averagePower(forChannel:0)+60)/60)),"seconds":rec.currentTime])
    if rec.currentTime>=90{me.voice("stop")}
   }
  }catch{audioState = .idle;emit(["kind":"voiceError","text":"Cannot open the microphone. Check your input device."])}
 }
 func applicationWillTerminate(_ notification:Notification){voice("cancel");writer.sync{}}
 func attachAudio(){
  let panel=NSOpenPanel();panel.allowedContentTypes=[.mp3,.mpeg4Audio,.wav];panel.allowsMultipleSelection=false
  panel.beginSheetModal(for:window){answer in
   guard answer == .OK,let u=panel.url else{return}
   guard let data=try? Data(contentsOf:u),data.count<=5_000_000 else{self.emit(["kind":"voiceError","text":"Select an audio file smaller than 5 MB."]);return}
   let mime=["mp3":"mpeg","wav":"wav","m4a":"mp4"][u.pathExtension.lowercased()] ?? "mp4"
   self.emit(["kind":"voice","audio":"data:audio/"+mime+";base64,"+data.base64EncodedString()])
  }
 }
 func publish(_ body:[String:Any]){
  guard let session=body["session"] as? String,UUID(uuidString:session) != nil else{return}
  let folder=connections.appendingPathComponent(session)
  do{
   if let review=body["audit"]{
    try fm.createDirectory(at:folder,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
    let bytes=try JSONSerialization.data(withJSONObject:review,options:.withoutEscapingSlashes)
    try bytes.write(to:folder.appendingPathComponent("audit.json"),options:.atomic)
   }else if fm.fileExists(atPath:folder.path){try fm.removeItem(at:folder)}
  }catch{emit(["kind":"notice","text":"Unable to update the agent connection."])}
 }
 // Requests and temporary responses live only in the paired connection directory.
 var processing=Set<URL>()
 func renderRequest(_ file:URL,session:String){
  let id=file.deletingPathExtension().lastPathComponent
  guard UUID(uuidString:id) != nil,!processing.contains(file),
        let payload=try? Data(contentsOf:file),payload.count<=70000,
        let message=(try? JSONSerialization.jsonObject(with:payload)) as? [String:Any],
        let expires=message["expires"] as? Double,message["session"] as? String==session,
        let params=message["params"] as? [String:Any],let page=params["page"] as? String else{return}
  let response=file.deletingPathExtension().appendingPathExtension("result")
  if expires<Date().timeIntervalSince1970{try? fm.removeItem(at:file);return}
  if fm.fileExists(atPath:response.path){return}
  processing.insert(file)
  let epoch=generation,frame=site.bounds,zoom=site.pageZoom
  func finish(_ value:[String:Any]){
   defer{processing.remove(file)}
   guard fm.fileExists(atPath:file.path),Date().timeIntervalSince1970<expires else{return}
   try? js(value).write(to:response,atomically:true,encoding:.utf8)
   try? fm.removeItem(at:file)
   DispatchQueue.main.asyncAfter(deadline:.now()+14){try? fm.removeItem(at:response)}
  }
  func authorized(_ next:@escaping(Bool)->Void){
   shell.evaluateJavaScript("canRender("+js(session)+","+js(page)+")"){ok,_ in
    next(ok as? Bool==true && self.generation==epoch && self.pageKey==page && !self.site.isLoading &&
         !self.site.isHidden && self.site.bounds==frame && self.site.pageZoom==zoom && Date().timeIntervalSince1970<expires)
   }
  }
  guard !busy else{finish(["error":"Another capture is in progress. Retry."]);return}
  busy=true
  authorized{ok in
   guard ok else{self.busy=false;finish(["error":"Open the approved page in After and close dialogs."]);return}
   self.run(["type":"regionBegin","params":params,"id":id]){obj in
    let meta=obj as? [String:Any]
    func end(_ image:NSImage?,_ info:[String:Any]){
     self.run(["type":"regionEnd","id":id]){state in
      self.busy=false
      guard (state as? [String:Any])?["stable"] as? Bool==true,let image=image else{
       finish(["error":"Region changed or could not be captured. Retry when stable."]);return
      }
      authorized{valid in
       guard valid,let cg=image.cgImage(forProposedRect:nil,context:nil,hints:nil),
             let bytes=NSBitmapImageRep(cgImage:cg).representation(using:.png,properties:[:]),bytes.count<=6000000 else{
        finish(["error":"Preview access changed or region too large."]);return
       }
       var output=info
       output["page"]=page;output["imageWidth"]=cg.width;output["imageHeight"]=cg.height
       finish(["info":output,"image":bytes.base64EncodedString()])
       self.emit(["kind":"rendered","session":session,"params":params])
      }
     }
    }
    guard let info=meta,let box=info["crop"] as? [String:Any],let x=box["x"] as? Double,let y=box["y"] as? Double,
          let w=box["width"] as? Double,let h=box["height"] as? Double else{
     self.busy=false;finish(["error":meta?["error"] ?? "Page is unavailable."]);return
    }
    let area=CGRect(x:x*zoom,y:y*zoom,width:w*zoom,height:h*zoom).intersection(frame)
    guard !area.isEmpty else{end(nil,info);return}
    let cfg=WKSnapshotConfiguration()
    cfg.rect=area;cfg.afterScreenUpdates=true
    cfg.snapshotWidth=NSNumber(value:min(w,1200,1600*w/h))
    self.site.takeSnapshot(with:cfg){image,_ in end(image,info)}
   }
  }
 }
 func messages(_ sessions:[String]){
  for session in sessions where UUID(uuidString:session) != nil{
   let folder=connections.appendingPathComponent(session)
   let files=(try? fm.contentsOfDirectory(at:folder,includingPropertiesForKeys:nil)) ?? []
   for file in files where file.pathExtension=="render"{renderRequest(file,session:session)}
   for url in files where url.pathExtension=="reply"{
    guard let d=try? Data(contentsOf:url),d.count<40000,let msg=(try? JSONSerialization.jsonObject(with:d)) as? [String:Any],msg["session"] as? String==session else{continue}
    shell.evaluateJavaScript("receive("+js(["kind":"reply","message":msg])+")"){success,err in
     if err==nil,success as? Bool==true{try? fm.removeItem(at:url)}
    }
   }
  }
 }

 func layout(){
  guard let site=site else{return}
  site.isHidden=cover || rect.width<10 || rect.height<10
  if site.isHidden{return}
  let height=window.contentView!.bounds.height
  // Keep native page inside the canvas while WebKit is computing a new responsive layout.
  let w=window.contentView!.bounds.width
  let right=w-min(412,max(326,w*0.26))
  let bottom=min(height,rect.maxY)
  site.frame=NSRect(x:rect.minX,y:height-bottom,width:max(1,min(round(rect.width),floor(right-rect.minX))),height:max(1,round(bottom-rect.minY)))
  let scale:CGFloat = logicalWidth>0 ? min(1,site.frame.width/logicalWidth) : 1
  if abs(site.pageZoom-scale)>0.001{site.pageZoom=scale}
 }
 func windowDidResize(_ notification:Notification){
  layout()
  shell?.evaluateJavaScript("if(typeof position==='function')position()",completionHandler:nil)
 }
 func emit(_ payload:Any){shell.evaluateJavaScript("receive("+js(payload)+")",completionHandler:nil)}
 func run(_ value:Any,_ done:((Any?)->Void)?=nil){
  site.callAsyncJavaScript("return globalThis.beanieCommand?.(message)",arguments:["message":value],in:nil,in:editorWorld){ result in
   if case .success(let obj)=result{done?(obj)}else{done?(nil)}
  }
 }
 var address:String {
  guard let url=site.url else{return ""}
  if url.isFileURL{return key(for:url)}
  return url.absoluteString
 }
 var pageKey:String {key(for:site.url)}
 func key(for address:URL?)->String {
  guard let url=address else{return demoURL}
  if url.isFileURL{return url.lastPathComponent=="collection.html" ? demoURL+"/collection":demoURL}
  var parts=URLComponents(url:url,resolvingAgainstBaseURL:false)
  // Distinguish application states without serializing URL parameters into the audit.
  let route=[parts?.percentEncodedQuery ?? "",parts?.percentEncodedFragment ?? ""]
  parts?.query=nil;parts?.fragment=nil;parts?.user=nil;parts?.password=nil
  if route.contains(where:{!$0.isEmpty}) {
   let digest=SHA256.hash(data:Data(route.joined(separator:"#").utf8))
   parts?.fragment="wh-state-"+digest.prefix(8).map{String(format:"%02x",$0)}.joined()
  }
  return parts?.string ?? ""
 }
 var observedAddress=""
 func state(){
  guard ready else{return}
  if !site.isLoading && observedAddress != address {observedAddress=address;run(["type":"routeCheck"])}
  emit(["kind":"state","address":address,"page":pageKey,"back":site.canGoBack,"forward":site.canGoForward,"loading":site.isLoading,"progress":site.estimatedProgress])
 }
 func navigate(_ str:String){
  guard let url=webURL(str) else {emit(["kind":"error","text":"Enter a valid website address."]);return}
  if url.isFileURL{site.loadFileURL(url,allowingReadAccessTo:demoDir)}else{site.load(URLRequest(url:url))}
 }
 func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
  let target=action.request.url
  if webView===shell {
   decisionHandler(target?.isFileURL==true && target?.deletingLastPathComponent().standardizedFileURL.path==uiDir.standardizedFileURL.path ? .allow:.cancel);return
  }
  guard let url=target else{decisionHandler(.cancel);return}
  if action.targetFrame?.isMainFrame==false{decisionHandler(url.isFileURL ? .cancel:.allow);return}
  if url.isFileURL && [landing,collection].map({$0.standardizedFileURL.path}).contains(url.standardizedFileURL.path){decisionHandler(.allow);return}
  guard ["https","http"].contains(url.scheme ?? "") else{decisionHandler(.cancel);return}
  if action.targetFrame==nil{webView.load(action.request);decisionHandler(.cancel)}else{decisionHandler(.allow)}
 }
 func webView(_ webView:WKWebView,didStartProvisionalNavigation nav:WKNavigation!){
  if webView===site{generation+=1;emit(["kind":"loading"]);state()}
 }
 func webView(_ webView:WKWebView,didFinish nav:WKNavigation!){
  if webView===site{state();emit(["kind":"loaded","page":pageKey])}
 }
 func failed(_ webView:WKWebView,_ error:Error){
  if webView===site && (error as NSError).code != NSURLErrorCancelled{
   state();emit(["kind":"error","text":error.localizedDescription])
  }
 }
 func webView(_ webView:WKWebView,didFailProvisionalNavigation nav:WKNavigation!,withError error:Error){failed(webView,error)}
 func webView(_ webView:WKWebView,didFail nav:WKNavigation!,withError error:Error){failed(webView,error)}
 func webViewWebContentProcessDidTerminate(_ webView:WKWebView){webView.reload()}
 func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping([URL]?)->Void){
  let panel=NSOpenPanel();panel.allowsMultipleSelection=parameters.allowsMultipleSelection
  panel.beginSheetModal(for:window){completionHandler($0 == .OK ? panel.urls:nil)}
 }
 func webView(_ webView:WKWebView,runJavaScriptAlertPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping()->Void){
  let a=NSAlert();a.messageText=frame.securityOrigin.host;a.informativeText=message;a.beginSheetModal(for:window){_ in completionHandler()}
 }
 func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void){
  let a=NSAlert();a.messageText=frame.securityOrigin.host;a.informativeText=message;a.addButton(withTitle:"OK");a.addButton(withTitle:"Cancel");a.beginSheetModal(for:window){completionHandler($0 == .alertFirstButtonReturn)}
 }
 func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
  guard message.frameInfo.isMainFrame,let body=message.body as? [String:Any],let kind=body["kind"] as? String else{return}
  if message.webView===site && message.name=="editor" {
   guard ready else{return}
   if kind=="route",let raw=body["document"] as? String,let target=webURL(raw),
      target.scheme==site.url?.scheme,target.host==site.url?.host,target.port==site.url?.port {
    // popstate can precede WKWebView.url by a run-loop turn. Bind the route to the document that emitted it.
    emit(["kind":"editor","page":key(for:target),"data":["kind":"route"],"address":raw]);return
   }
   emit(["kind":"editor","page":pageKey,"data":body]);return
  }
  guard message.webView===shell && message.name=="studio" else{return}
  switch kind {
  case "theme":
   switch body["value"] as? String{case "light":site.appearance=NSAppearance(named:.aqua);case "dark":site.appearance=NSAppearance(named:.darkAqua);default:site.appearance=nil}
  case "step":if let id=body["id"] as? String{flowCapture(id)}
  case "voice":voice(body["action"] as? String ?? "cancel")
  case "attach":attachAudio()
  case "publish":publish(body)
  case "messages":messages(body["sessions"] as? [String] ?? [])
  case "boot":
   ready=true
   var data:Any=NSNull()
   writer.sync{}
   let file=storage.appendingPathComponent("projects.json")
   if fm.fileExists(atPath:file.path){
    if let bytes=try? Data(contentsOf:file),let obj=(try? JSONSerialization.jsonObject(with:bytes)) as? [String:Any],let list=obj["projects"] as? [[String:Any]],!list.isEmpty,list.allSatisfy({$0["ops"] is [Any] && $0["home"] is String}){data=obj}
    else{unreadable=true}
   }
   emit(["kind":"workspace","readOnly":unreadable,"data":data,"server":Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("beanie-mcp").path])
  case "save":
   guard !unreadable,let snapshot=body["data"] as? [String:Any] else{return}
   let folder=storage,revision=body["revision"] as? Int ?? 0
   writer.async {
    do{
     try fm.createDirectory(at:folder,withIntermediateDirectories:true)
     let bytes=try JSONSerialization.data(withJSONObject:snapshot,options:.withoutEscapingSlashes)
     try bytes.write(to:folder.appendingPathComponent("projects.json"),options:.atomic)
     DispatchQueue.main.async{self.emit(["kind":"saved","revision":revision])}
    }catch{DispatchQueue.main.async{self.emit(["kind":"saveError","revision":revision])}}
   }
  case "box":
   rect=NSRect(x:body["x"] as? CGFloat ?? 0,y:body["y"] as? CGFloat ?? 0,width:body["w"] as? CGFloat ?? 0,height:body["h"] as? CGFloat ?? 0)
   logicalWidth=body["width"] as? CGFloat ?? 0
   cover=body["cover"] as? Bool ?? false;layout()
  case "go":navigate(body["url"] as? String ?? "")
  case "forward":site.goForward()
  case "back":site.goBack()
  case "reload":site.reload()
  case "stop":site.stopLoading()
  case "edit":if let command=body["data"] as? [String:Any]{
    if command["type"] as? String=="lock",command["locked"] as? Bool==true{window.makeFirstResponder(shell)}
    run(command)
   }
  case "capture":if let id=body["id"] as? String{capture(id)}
  case "export":if let name=body["name"] as? String,let content=body["content"] as? String{export(name,content)}
  case "copy":if let text=body["text"] as? String{NSPasteboard.general.clearContents();NSPasteboard.general.setString(text,forType:.string)}
  default:break
  }
 }
 func export(_ name:String,_ content:String){
  let panel=NSSavePanel();panel.nameFieldStringValue=name;panel.canCreateDirectories=true
  panel.beginSheetModal(for:window){result in
   guard result == .OK,let url=panel.url else{return}
   do{try content.write(to:url,atomically:true,encoding:.utf8);self.emit(["kind":"notice","text":"Saved "+url.lastPathComponent])}
   catch{self.emit(["kind":"error","text":error.localizedDescription])}
  }
 }
 func photo(_ done:@escaping(String)->Void){
  let config=WKSnapshotConfiguration();config.snapshotWidth=NSNumber(value:min(1250,Int(site.bounds.width)))
  DispatchQueue.main.asyncAfter(deadline:.now()+0.22){
   self.site.takeSnapshot(with:config){image,_ in
    guard let img=image,let cg=img.cgImage(forProposedRect:nil,context:nil,hints:nil),let data=NSBitmapImageRep(cgImage:cg).representation(using:.jpeg,properties:[.compressionFactor:0.73])else{done("");return}
    done("data:image/jpeg;base64,"+data.base64EncodedString())
   }
  }
 }
 func flowCapture(_ id:String){
  guard !busy else{emit(["kind":"step","id":id,"image":""]);return}
  busy=true;let current=generation
  run(["type":"mask","enable":true]){_ in self.photo{image in
   if self.generation==current{self.run(["type":"mask","enable":false])}
   self.busy=false;self.emit(["kind":"step","id":id,"image":current==self.generation ? image:""])
  }}
 }
 func capture(_ id:String){
  guard !busy else{emit(["kind":"captureError","text":"Finish the current capture first."]);return};busy=true
  let at=generation,initial=self.address,frame=self.site.bounds
  run(["type":"capture","phase":"before","id":id]){_ in self.photo{one in
   self.run(["type":"capture","phase":"after","id":id]){_ in self.photo{two in
    self.run(["type":"capture","phase":"end","id":id]);self.busy=false
    if at==self.generation && initial==self.address && frame==self.site.bounds && !one.isEmpty && !two.isEmpty{self.emit(["kind":"shots","id":id,"before":one,"after":two])}
    else{self.emit(["kind":"captureError","text":"The page changed. Try capturing again."])}
   }}
  }}
 }
}
let app=NSApplication.shared
let delegate=Beanie()
app.setActivationPolicy(.regular)
app.delegate=delegate
app.run()

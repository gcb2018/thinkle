import AppKit
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let task = Process()
let root = Bundle.main.resourceURL!.appendingPathComponent("game")
task.executableURL = root.appendingPathComponent("node")
task.arguments = [root.appendingPathComponent("start.mjs").path]
let dutch = Locale.preferredLanguages.first?.hasPrefix("nl") == true
func text(_ en:String, _ nl:String) -> String { dutch ? nl : en }
func failed(){
 let alert = NSAlert()
 alert.messageText = text("Thinkle could not start","Thinkle kon niet starten")
 alert.informativeText = text("Check whether another copy is running on port 5067.","Controleer of Thinkle al draait op poort 5067.")
 alert.runModal()
 exit(1)
}
class Controller: NSObject, NSApplicationDelegate {
 func applicationWillTerminate(_ note: Notification) { if task.isRunning {task.terminate()} }
 func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool {true}
 @objc func play(){NSWorkspace.shared.open(URL(string:"http://127.0.0.1:5067/welcome")!)}
 @objc func password(){
 let file = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".thinkle.sqlite.parent")
 NSWorkspace.shared.activateFileViewerSelecting([file])
 }
 @objc func stop(){app.terminate(nil)}
}
let controller=Controller()
app.delegate=controller
let window=NSWindow(contentRect:NSRect(x:0,y:0,width:440,height:225),styleMask:[.titled,.closable,.miniaturizable],backing:.buffered,defer:false)
window.title="Thinkle"
let title=NSTextField(labelWithString:text("Keep this window open while you play.","Laat dit venster open tijdens het spelen."))
let stack=NSStackView()
stack.orientation = .vertical
stack.spacing=12
stack.addArrangedSubview(title)
for (name,action) in [(text("Open Thinkle","Open Thinkle"),#selector(Controller.play)),(text("Show parent key file in Finder","Toon ouderbestand in Finder"),#selector(Controller.password)),(text("Quit","Afsluiten"),#selector(Controller.stop))] {
 stack.addArrangedSubview(NSButton(title:name,target:controller,action:action))
}
stack.frame=window.contentView!.bounds
window.contentView!.addSubview(stack)
window.center()
window.makeKeyAndOrderFront(nil)
app.activate(ignoringOtherApps:true)
task.terminationHandler = { process in
 if process.terminationStatus != 0 && process.terminationReason == .exit {DispatchQueue.main.async{failed()}}
}
do {try task.run()} catch {failed()}
app.run()

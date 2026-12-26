import Capacitor
import CoreBluetooth
import UIKit

// Asks for Bluetooth, and for it to be on (ENC-016). It does not look for anyone yet.
@objc(Nearby)
public class Nearby: CAPPlugin, CAPBridgedPlugin, CBCentralManagerDelegate {
    public let identifier = "Nearby"
    public let jsName = "Nearby"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "settings", returnType: CAPPluginReturnPromise)
    ]
    private var radio: CBCentralManager?
    private var waiting: [CAPPluginCall] = []

    // The prompt pauses the app, so coming back means it was answered.
    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(settleSoon), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    // Reading the answer must never show the prompt, so nothing is started until the player has been asked.
    @objc func state(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            switch CBManager.authorization {
            case .notDetermined: call.resolve(["state": "ask"])
            case .allowedAlways: self.start(call, alert: false)
            default: call.resolve(["state": "no"])
            }
        }
    }

    @objc func ask(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            switch CBManager.authorization {
            case .notDetermined, .allowedAlways: self.start(call, alert: true)
            default: call.resolve(["state": "no"])
            }
        }
    }

    @objc func settings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
            call.resolve(["state": "no"])
        }
    }

    // A new manager each time, because the phone only offers to turn Bluetooth on when one starts.
    private func start(_ call: CAPPluginCall, alert: Bool) {
        waiting.append(call)
        radio = CBCentralManager(delegate: self, queue: .main, options: [CBCentralManagerOptionShowPowerAlertKey: alert])
        settleSoon()
    }

    public func centralManagerDidUpdateState(_ central: CBCentralManager) {
        guard central === radio, CBManager.authorization != .notDetermined else { return }
        let state: String
        switch central.state {
        case .poweredOn: state = "on"
        case .poweredOff: state = "off"
        case .unauthorized: state = "no"
        case .unsupported: state = "none"
        default: return
        }
        answer(state)
    }

    private func answer(_ state: String) {
        waiting.forEach { $0.resolve(["state": state]) }
        waiting = []
    }

    // The radio may never report back. With no prompt on screen, answer from what the phone allows, so the game is never left waiting.
    @objc private func settleSoon() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
            guard let self, !self.waiting.isEmpty, UIApplication.shared.applicationState == .active else { return }
            switch CBManager.authorization {
            case .notDetermined: self.answer("ask")
            case .allowedAlways: self.answer("off")
            default: self.answer("no")
            }
        }
    }
}

class GameViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(Nearby())
    }
}

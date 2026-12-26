import Capacitor
import CoreBluetooth
import Security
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

// Keeps the player's key in the Keychain, on this phone only (PRV-001).
@objc(Safe)
public class Safe: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "Safe"
    public let jsName = "Safe"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]
    private let item: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "breedable",
        kSecAttrAccount as String: "key"
    ]

    // "Nothing there" and "can't read it now" are different: a new player is only ever made for the first.
    @objc func get(_ call: CAPPluginCall) {
        var found: CFTypeRef?
        let ask = item.merging([kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]) { a, _ in a }
        let status = SecItemCopyMatching(ask as CFDictionary, &found)
        if status == errSecSuccess, let data = found as? Data, let key = String(data: data, encoding: .utf8) {
            call.resolve(["value": key])
        } else if status == errSecItemNotFound {
            call.resolve([:])
        } else {
            call.reject("can't read it now")
        }
    }

    @objc func set(_ call: CAPPluginCall) {
        guard let value = call.getString("value") else { return call.reject("nothing to keep") }
        SecItemDelete(item as CFDictionary)
        let new = item.merging([
            kSecValueData as String: Data(value.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]) { a, _ in a }
        SecItemAdd(new as CFDictionary, nil) == errSecSuccess ? call.resolve() : call.reject("not saved")
    }
}

class GameViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(Nearby())
        bridge?.registerPluginInstance(Safe())
    }
}

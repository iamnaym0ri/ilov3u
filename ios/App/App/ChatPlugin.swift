import Capacitor
import Photos
import Security
import UIKit

/// The chat's native helpers (src/lib/appChat.js), registered in MainViewController:
/// - setPrivacy: with the chat lock on, a cover hides the messages from the app switcher's
///   snapshot, and notification previews stay "something new ♡" (Shared/AppSignals.swift
///   ChatPreviews, which the notification extension reads);
/// - setCover: the same cover for the whole app, on while the app lock or locked notifications
///   are (phase 4c); kept on this phone, so a launch is covered before the web view has loaded;
/// - saveToPhotos: a photo or video from the chat (opened on the phone first, so it's the real
///   picture, not the sealed bytes) saved into the Photos app, asking only to add;
/// - pickEmoji: Apple's own emoji keyboard, straight away, for reacting with any emoji: the first
///   emoji tapped comes back, or nothing if the keyboard is put away.
///
/// Phase 5a: the chat is sealed items on the core, so the passphrase keyring's methods (setKeys,
/// hasKey, setIdentity, getIdentity, clear) are gone, and their Keychain items are removed once.
@objc(ChatPlugin)
public class ChatPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ChatPlugin"
    public let jsName = "AppChat"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setPrivacy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setCover", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveToPhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pickEmoji", returnType: CAPPluginReturnPromise),
    ]

    /// The passphrase keyring's Keychain items (before phase 5a), removed once on this phone.
    private static let legacyKeychain: [[String: Any]] = [
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "love.ilov3u.app.chat-keys",
         kSecAttrAccessGroup as String: ChatPreviews.appGroup],
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "love.ilov3u.app.chat-identity"],
    ]
    private static let legacyGoneKey = "love.ilov3u.app.chatKeyringGone"
    /// Why the cover is on: "chat" (the chat lock, while the chat is open) and "app" (the app lock or
    /// locked notifications). Any reason puts it on.
    private var coverReasons: Set<String> = []
    private var cover: UIView?
    /// Whether "app" was on when the app last ran (not a secret: only whether to cover).
    private static let appCoverKey = "love.ilov3u.app.cover"
    /// The cover's colour: opaque, so nothing of the screen shows through (a blur kept its shapes).
    static let coverColor = UIColor(red: 232 / 255, green: 219 / 255, blue: 242 / 255, alpha: 1)

    override public func load() {
        if UserDefaults.standard.bool(forKey: Self.appCoverKey) { coverReasons.insert("app") }
        Self.removeLegacyKeyring()
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(willResignActive), name: UIApplication.willResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(didBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    /// The old keyring's chat keys and private keys, gone from the Keychain (once; a phone that
    /// never had them just marks it done).
    static func removeLegacyKeyring() {
        let defaults = UserDefaults.standard
        guard !defaults.bool(forKey: legacyGoneKey) else { return }
        for query in legacyKeychain { SecItemDelete(query as CFDictionary) }
        defaults.set(true, forKey: legacyGoneKey)
    }

    // MARK: saving a photo or video to the Photos app

    /// { data: base64, type: "image" | "video", mime }. Asks for add-only access the first time;
    /// rejects with code "denied" when it's off (the chat says where to turn it on).
    @objc func saveToPhotos(_ call: CAPPluginCall) {
        guard let encoded = call.getString("data"), let data = Data(base64Encoded: encoded), !data.isEmpty else {
            call.reject("Nothing to save", "empty")
            return
        }
        let isVideo = call.getString("type") == "video"
        let mime = (call.getString("mime") ?? "").lowercased()
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                call.reject("Photos access is off", "denied")
                return
            }
            var videoFile: URL?
            if isVideo {
                let ext = mime.contains("quicktime") ? "mov" : "mp4"
                let url = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-\(UUID().uuidString).\(ext)")
                do {
                    try data.write(to: url)
                } catch {
                    call.reject("Couldn't save the video", "write")
                    return
                }
                videoFile = url
            }
            // Photos takes JPEG, PNG, HEIC and GIF as they are; anything else (WebP) goes in as a JPEG.
            let photo: Data? = isVideo ? nil
                : ["image/jpeg", "image/jpg", "image/png", "image/heic", "image/heif", "image/gif"].contains(mime) ? data
                : UIImage(data: data)?.jpegData(compressionQuality: 0.95)
            if !isVideo && photo == nil {
                call.reject("That picture couldn't be read", "decode")
                return
            }
            PHPhotoLibrary.shared().performChanges({
                let request = PHAssetCreationRequest.forAsset()
                if let videoFile {
                    request.addResource(with: .video, fileURL: videoFile, options: nil)
                } else if let photo {
                    request.addResource(with: .photo, data: photo, options: nil)
                }
            }) { saved, error in
                if let videoFile { try? FileManager.default.removeItem(at: videoFile) }
                saved ? call.resolve() : call.reject(error?.localizedDescription ?? "Couldn't save", "failed")
            }
        }
    }

    // MARK: Apple's emoji keyboard, for a reaction

    private var emojiField: EmojiField?
    private var emojiCall: CAPPluginCall?

    @objc func pickEmoji(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.finishEmoji(nil)
            guard let host = self.bridge?.viewController?.view else {
                call.resolve([:])
                return
            }
            let field = EmojiField(frame: CGRect(x: -40, y: -40, width: 1, height: 1))
            // Letters typed instead are cleared; the keyboard stays until an emoji or it's put away.
            field.onChange = { [weak self, weak field] text in
                if Self.emoji(in: text) != nil { self?.finishEmoji(text) } else { field?.text = "" }
            }
            field.onEnd = { [weak self] in self?.finishEmoji(nil) }
            host.addSubview(field)
            self.emojiField = field
            self.emojiCall = call
            if !field.becomeFirstResponder() { self.finishEmoji(nil) }
        }
    }

    /// Hands back the first emoji typed (a whole one: skin tones, families, flags), and puts the keyboard away.
    private func finishEmoji(_ text: String?) {
        guard let call = emojiCall else { return }
        emojiCall = nil
        let field = emojiField
        emojiField = nil
        field?.onChange = nil
        field?.onEnd = nil
        field?.resignFirstResponder()
        field?.removeFromSuperview()
        call.resolve(text.flatMap { Self.emoji(in: $0) }.map { ["emoji": $0] } ?? [:])
    }

    private static func emoji(in text: String) -> String? {
        text.first(where: { character in
            character.unicodeScalars.contains { $0.properties.isEmojiPresentation || $0.value == 0xFE0F }
        }).map { String($0) }
    }

    // MARK: the privacy cover (the chat lock; the app lock and locked notifications)

    @objc func setPrivacy(_ call: CAPPluginCall) {
        let hidePreviews = call.getBool("hidePreviews") ?? false
        let isNew = ChatPreviews.hidden != hidePreviews
        ChatPreviews.set(hidden: hidePreviews)
        // the widget "latest from them" closes its envelope, or opens it again
        if isNew { LatestFromThem.lockChanged(isHidden: hidePreviews) }
        if hidePreviews { DrawnOnScreen.wipe() }
        let on = call.getBool("cover") ?? false
        DispatchQueue.main.async { self.setReason("chat", on) }
        call.resolve()
    }

    @objc func setCover(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        UserDefaults.standard.set(on, forKey: Self.appCoverKey)
        DispatchQueue.main.async { self.setReason("app", on) }
        call.resolve()
    }

    private func setReason(_ reason: String, _ on: Bool) {
        if on {
            coverReasons.insert(reason)
        } else {
            coverReasons.remove(reason)
        }
        if coverReasons.isEmpty { removeCover() }
    }

    /// Put up as the app leaves the screen, before iOS takes the app switcher's picture.
    @objc private func willResignActive() {
        // The app lock's own Face ID prompt: what's under it is the locked screen or the opening.
        guard !AuthPlugin.promptOverLock else { return }
        guard !coverReasons.isEmpty, cover == nil, let window = bridge?.viewController?.view.window else { return }
        let view = UIView(frame: window.bounds)
        view.backgroundColor = Self.coverColor
        view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.accessibilityIdentifier = "privacy-cover"
        let lock = UIImageView(image: UIImage(systemName: "lock.heart.fill"))
        lock.tintColor = UIColor(red: 0.671, green: 0.349, blue: 0.522, alpha: 1)
        lock.contentMode = .scaleAspectFit
        lock.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(lock)
        NSLayoutConstraint.activate([
            lock.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            lock.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            lock.widthAnchor.constraint(equalToConstant: 56),
            lock.heightAnchor.constraint(equalToConstant: 56),
        ])
        window.addSubview(view)
        cover = view
    }

    @objc private func didBecomeActive() {
        removeCover()
    }

    private func removeCover() {
        cover?.removeFromSuperview()
        cover = nil
    }
}

/// A field no one sees that opens on the emoji keyboard (its input mode is the system's "emoji" one,
/// when partner A has it among partner A's keyboards; otherwise partner A's usual keyboard, with its emoji key).
final class EmojiField: UITextField, UITextFieldDelegate {
    var onChange: ((String) -> Void)?
    var onEnd: (() -> Void)?

    override init(frame: CGRect) {
        super.init(frame: frame)
        delegate = self
        autocorrectionType = .no
        spellCheckingType = .no
        alpha = 0.01
        addTarget(self, action: #selector(changed), for: .editingChanged)
    }

    required init?(coder: NSCoder) {
        nil
    }

    override var textInputContextIdentifier: String? { "love.ilov3u.app.reaction-emoji" }

    override var textInputMode: UITextInputMode? {
        UITextInputMode.activeInputModes.first { $0.primaryLanguage == "emoji" } ?? super.textInputMode
    }

    @objc private func changed() {
        if let text, !text.isEmpty { onChange?(text) }
    }

    func textFieldDidEndEditing(_ textField: UITextField) {
        onEnd?()
    }
}

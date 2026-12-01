import Foundation
import Capacitor
import ImageIO
import Vision

@objc(ProductLabelTextPlugin)
public class ProductLabelTextPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ProductLabelTextPlugin"
    public let jsName = "ProductLabelText"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise)
    ]

    @objc func recognize(_ call: CAPPluginCall) {
        guard let input = call.getString("imageBase64"), !input.isEmpty,
              input.count <= 14_000_000, let data = Data(base64Encoded: input),
              let source = CGImageSourceCreateWithData(data as CFData, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
            call.reject("Etiketin kuvaa ei voitu lukea tai se on liian suuri.")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let request = VNRecognizeTextRequest()
            request.recognitionLevel = .accurate
            request.usesLanguageCorrection = true
            do {
                let handler = VNImageRequestHandler(cgImage: image, options: [:])
                try handler.perform([request])
                let text = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
                call.resolve(["text": text])
            } catch {
                call.reject("Etiketin tekstintunnistus epäonnistui.", nil, error)
            }
        }
    }
}

// Reads image paths from stdin and prints one JSON line per image and setting.
// Apple Vision, accurate mode, Vietnamese only, once without and once with
// the built-in language correction.
import Foundation
import Vision

while let path = readLine() {
  for correction in [false, true] {
    autoreleasepool {
      let request = VNRecognizeTextRequest()
      request.revision = VNRecognizeTextRequestRevision3
      request.recognitionLevel = .accurate
      request.recognitionLanguages = ["vi-VT"]
      request.automaticallyDetectsLanguage = false
      request.usesLanguageCorrection = correction
      let handler = VNImageRequestHandler(url: URL(fileURLWithPath: path))
      do { try handler.perform([request]) } catch {
        FileHandle.standardError.write("\(path): \(error)\n".data(using: .utf8)!)
        exit(1)
      }
      // y is measured from the top of the image, 0 to 1.
      let lines: [[String: Any]] = (request.results ?? []).compactMap { box in
        guard let text = box.topCandidates(1).first?.string else { return nil }
        return ["y": 1 - box.boundingBox.midY, "x": box.boundingBox.minX, "text": text]
      }
      let row: [String: Any] = [
        "image": (path as NSString).lastPathComponent, "correction": correction, "lines": lines,
      ]
      let data = try! JSONSerialization.data(withJSONObject: row, options: [.sortedKeys])
      print(String(data: data, encoding: .utf8)!)
    }
  }
}

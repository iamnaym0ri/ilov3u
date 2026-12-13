// A short neutral sample video for the two-phone chat run (scripts/ios-flow.mjs, #269: an album
// mixed with a video): 2 s, 640 × 360, H.264, soft tints fading into each other. No camera, no
// real footage. swift ios/scripts/make-sample-video.swift <out.mp4>
import AVFoundation
import CoreVideo
import Foundation

let out = URL(fileURLWithPath: CommandLine.arguments[1])
try? FileManager.default.removeItem(at: out)
let width = 640, height = 360, fps: Int32 = 30, frames = 60
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height])
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height])
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)
let from: [Double] = [0xf6, 0xd3, 0xe1], to: [Double] = [0xd9, 0xe6, 0xf5]
for i in 0..<frames {
  while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.01) }
  var buffer: CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
  guard let pixels = buffer else { fatalError("no pixel buffer") }
  CVPixelBufferLockBaseAddress(pixels, [])
  let base = CVPixelBufferGetBaseAddress(pixels)!.assumingMemoryBound(to: UInt8.self)
  let row = CVPixelBufferGetBytesPerRow(pixels)
  let t = Double(i) / Double(frames - 1)
  let c = (0..<3).map { UInt8(from[$0] + (to[$0] - from[$0]) * t) }
  for y in 0..<height {
    for x in 0..<width {
      let p = base + y * row + x * 4
      // a white band moving across, so it plays visibly
      let band = abs(x - Int(t * Double(width))) < 24
      p[0] = band ? 255 : c[2]; p[1] = band ? 255 : c[1]; p[2] = band ? 255 : c[0]; p[3] = 255
    }
  }
  CVPixelBufferUnlockBaseAddress(pixels, [])
  adaptor.append(pixels, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { fatalError("the video wasn't written: \(String(describing: writer.error))") }
print(out.path)

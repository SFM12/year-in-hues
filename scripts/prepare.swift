// Build oriented working copies outside the originals directory. Do not copy GPS.
import Foundation
import ImageIO
import Darwin
umask(0o077)
let args = CommandLine.arguments
guard args.count == 4, let year = Int(args[1]), (1900...2200).contains(year) else {
    fputs("swift scripts/prepare.swift YEAR ORIGINALS NEW_DIR\n", stderr)
    exit(1)
}
let root = URL(fileURLWithPath: args[2], isDirectory: true)
let out = URL(fileURLWithPath: args[3], isDirectory: true)
let fm = FileManager.default
let files = try fm.contentsOfDirectory(at: root, includingPropertiesForKeys: [.isRegularFileKey,.isSymbolicLinkKey], options: .skipsHiddenFiles)
try fm.createDirectory(at: out, withIntermediateDirectories: false)
var count = 0
var skipped = 0
for file in files.sorted(by: { $0.path < $1.path }) {
    let values = try file.resourceValues(forKeys: [.isRegularFileKey,.isSymbolicLinkKey])
    if values.isRegularFile != true || values.isSymbolicLink == true { continue }
    autoreleasepool {
        guard let src = CGImageSourceCreateWithURL(file as CFURL, nil) else { skipped += 1; return }
        let meta = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [String: Any]
        let exif = meta?[kCGImagePropertyExifDictionary as String] as? [String: Any]
        let date = exif?["DateTimeOriginal"] as? String
        let stem = file.deletingPathExtension().lastPathComponent
        if let d = date, !d.hasPrefix("\(year):") { skipped += 1; return }
        let options = [kCGImageSourceCreateThumbnailFromImageAlways:true,
                       kCGImageSourceCreateThumbnailWithTransform:true,
                       kCGImageSourceThumbnailMaxPixelSize:3600] as CFDictionary
        let target = out.appendingPathComponent(stem + ".jpg")
        guard !fm.fileExists(atPath: target.path),
              let image = CGImageSourceCreateThumbnailAtIndex(src, 0, options),
              let dst = CGImageDestinationCreateWithURL(target as CFURL, "public.jpeg" as CFString, 1, nil)
        else { skipped += 1; return }
        CGImageDestinationAddImage(dst,image,[kCGImageDestinationLossyCompressionQuality:0.97] as CFDictionary)
        guard CGImageDestinationFinalize(dst) else { skipped += 1; return }
        count += 1
        print(stem + "\t" + (date ?? "unverified"))
    }
}
fputs("Converted \(count), skipped \(skipped)\n", stderr)
if count == 0 { exit(1) }

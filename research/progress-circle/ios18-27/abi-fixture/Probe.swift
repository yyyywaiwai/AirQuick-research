import Foundation
import SwiftUI
import Sharing
import DeviceDiscoveryUI
@_cdecl("aq_probe") public func aqProbe(_ raw: UnsafeRawPointer, _ endpointString: UnsafePointer<CChar>, _ transferString: UnsafePointer<CChar>, _ progress: Double) {
    guard let endpoint = UUID(uuidString: String(cString: endpointString)), let transfer = UUID(uuidString: String(cString: transferString)) else { return }
    let kind = _DDNodeDecoration.Kind.transferring(isSending: true, progress: progress, itemsDescription: "", totalBytes: nil, bytesCopied: 0, timeRemainingInSeconds: 0, cancel: {})
    let decoration = _DDNodeDecoration(kind, preview: Image(systemName: "doc.fill"), transferID: SFAirDrop.TransferIdentifier(transfer))
    raw.assumingMemoryBound(to: AirDropDiscoveryView.self).pointee.decorate(endpoint, with: decoration)
}

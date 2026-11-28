import Foundation

@_silgen_name("AQSelectionSwiftSink")
private func aqSelectionSink(_ uuid: UUID, _ controller: NSObject)

extension NSObject {
    @inline(never) @_silgen_name("AQSelectionSwiftFixture")
    func aqSelectionFixture(_ uuid: UUID) {
        aqSelectionSink(uuid, self)
    }
}

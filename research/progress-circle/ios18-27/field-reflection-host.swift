import Foundation
import ObjectiveC.runtime
class Fixture: NSObject { let first: Int = 7; let field = UUID(); let last: String = "example" }
let f = Fixture()
var count: UInt32 = 0
let ivars = class_copyIvarList(type(of: f), &count)
print("ivarCount=\(count)")
if let ivars { for i in 0..<Int(count) { let ivar=ivars[i]; print("\(String(cString: ivar_getName(ivar)!)) offset=\(ivar_getOffset(ivar)) type=\(ivar_getTypeEncoding(ivar).map {String(cString:$0)} ?? "nil")") }; free(ivars) }
print("mirrorFields=\(Mirror(reflecting: f).children.map { $0.label ?? "nil" })")

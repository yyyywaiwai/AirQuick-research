#import <Foundation/Foundation.h>

// Compile-only calling-convention fixture. These functions are not production hooks.
typedef void AQSelectionFn(const void *, id __attribute__((swift_context))) __attribute__((swiftcall));
extern AQSelectionFn *AQSelectionOriginal;
extern BOOL AQSelectionIsFixture(const void *, id);
extern void AQSelectionRecordFixture(const void *, id);

__attribute__((swiftcall, noinline)) void AQSelectionReplacementFixture(const void *uuid, id __attribute__((swift_context)) controller) {
    if (AQSelectionIsFixture(uuid, controller)) AQSelectionRecordFixture(uuid, controller);
    else AQSelectionOriginal(uuid, controller);
}

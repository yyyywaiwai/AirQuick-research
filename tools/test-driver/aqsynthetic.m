// Synthetic touch construction follows KIF; see KIF-LICENSE.
#import <UIKit/UIKit.h>
#import <dlfcn.h>
#import <mach/mach_time.h>
#import <math.h>

@interface UITouch (AQTestPrivate)
- (void)setWindow:(UIWindow *)window;
- (void)setView:(UIView *)view;
- (void)setTapCount:(NSUInteger)count;
- (void)setTimestamp:(NSTimeInterval)timestamp;
- (void)setPhase:(UITouchPhase)phase;
- (void)_setIsFirstTouchForView:(BOOL)value;
- (void)_setLocationInWindow:(CGPoint)point resetPrevious:(BOOL)reset;
- (void)_setHidEvent:(CFTypeRef)event;
@end
@interface UIApplication (AQTestPrivate)
- (UIEvent *)_touchesEventForWindow:(UIWindow *)window;
@end
@interface UIEvent (AQTestPrivate)
- (void)_clearTouches;
- (void)_addTouch:(UITouch *)touch forDelayedDelivery:(BOOL)delayed;
- (void)_setHIDEvent:(CFTypeRef)event;
@end

static UIWindow *activeWindow(void) {
    UIApplication *app = UIApplication.sharedApplication;
    if (app.applicationState != UIApplicationStateActive) return nil;
    for (UIScene *scene in app.connectedScenes) {
        if (scene.activationState != UISceneActivationStateForegroundActive || ![scene isKindOfClass:UIWindowScene.class]) continue;
        for (UIWindow *window in ((UIWindowScene *)scene).windows) if (window.isKeyWindow) return window;
    }
    return nil;
}
static UIWindow *explicitWindow(uint64_t handle) {
    if (!handle) return nil;
    UIApplication *app = UIApplication.sharedApplication;
    BOOL foreground = app.applicationState == UIApplicationStateActive;
    for (UIScene *scene in app.connectedScenes) if (scene.activationState == UISceneActivationStateForegroundActive) foreground = YES;
    if (!foreground) return nil;
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
    for (UIWindow *window in app.windows) {
#pragma clang diagnostic pop
        if ((uintptr_t)(__bridge void *)window != handle) continue;
        return !window.hidden && window.alpha > 0.01 ? window : nil;
    }
    return nil;
}
static void onMain(dispatch_block_t block) {
    if (NSThread.isMainThread) block(); else dispatch_sync(dispatch_get_main_queue(), block);
}
static const char *inspectWindow(uint64_t handle, BOOL explicit, double x, double y) {
    static char output[1024];
    onMain(^{
        UIWindow *window = explicit ? explicitWindow(handle) : activeWindow();
        CGPoint p = CGPointMake(x, y);
        if (!window || !isfinite(x) || !isfinite(y) || !CGRectContainsPoint(window.bounds, p)) {
            snprintf(output, sizeof output, "no active key window or out of bounds"); return;
        }
        UIView *view = [window hitTest:p withEvent:nil];
        NSMutableArray *classes = [NSMutableArray array];
        for (UIView *v = view; v; v = v.superview) [classes addObject:NSStringFromClass(v.class)];
        snprintf(output, sizeof output, "%s", [[classes componentsJoinedByString:@" -> "] UTF8String]);
    });
    return output;
}
__attribute__((visibility("default"))) const char *AQTestInspect(double x, double y) { return inspectWindow(0, NO, x, y); }
__attribute__((visibility("default"))) const char *AQTestInspectWindow(uint64_t window, double x, double y) { return inspectWindow(window, YES, x, y); }
static CFTypeRef makeHID(CGPoint point, BOOL down) {
    void *lib = dlopen("/System/Library/Frameworks/IOKit.framework/IOKit", RTLD_NOW);
    if (!lib) return NULL;
    CFTypeRef (*hand)(CFAllocatorRef, uint64_t, uint32_t, uint32_t, uint32_t, uint32_t, uint32_t, double, double, double, double, double, Boolean, Boolean, uint32_t) = dlsym(lib, "IOHIDEventCreateDigitizerEvent");
    CFTypeRef (*finger)(CFAllocatorRef, uint64_t, uint32_t, uint32_t, uint32_t, double, double, double, double, double, double, double, double, double, double, Boolean, Boolean, uint32_t) = dlsym(lib, "IOHIDEventCreateDigitizerFingerEventWithQuality");
    void (*setInt)(CFTypeRef, int, int) = dlsym(lib, "IOHIDEventSetIntegerValue");
    void (*append)(CFTypeRef, CFTypeRef) = dlsym(lib, "IOHIDEventAppendEvent");
    if (!hand || !finger || !setInt || !append) return NULL;
    uint64_t ts = mach_absolute_time();
    CFTypeRef root = hand(kCFAllocatorDefault, ts, 3, 0, 0, 2, 0, 0, 0, 0, 0, 0, false, true, 0);
    CFTypeRef child = finger(kCFAllocatorDefault, ts, 1, 2, 3, point.x, point.y, 0, 0, 0, 5, 5, 1, 1, 1, down, down, 0);
    if (!root || !child) { if (root) CFRelease(root); if (child) CFRelease(child); return NULL; }
    setInt(root, 0xb0019, 1); setInt(child, 0xb0019, 1); append(root, child); CFRelease(child); return root;
}
// Returns 0 only after both UIEvents are sent; UI response still requires verification.
static int tapWindow(uint64_t handle, BOOL explicit, double x, double y, const char *expectedClass) {
    if (!isfinite(x) || !isfinite(y) || !expectedClass || !*expectedClass) return 2;
    __block int result = 1;
    onMain(^{ @autoreleasepool { @try {
        UIWindow *window = explicit ? explicitWindow(handle) : activeWindow(); CGPoint point = CGPointMake(x, y);
        if (!window || !CGRectContainsPoint(window.bounds, point)) return;
        UIView *target = [window hitTest:point withEvent:nil]; Class wanted = NSClassFromString(@(expectedClass));
        BOOL matches = NO; for (UIView *v = target; v; v = v.superview) if (wanted && [v isKindOfClass:wanted]) { matches = YES; break; }
        if (!matches) return;
        UITouch *touch = [[UITouch alloc] init]; UIApplication *app = UIApplication.sharedApplication;
        SEL selectors[] = {@selector(setWindow:), @selector(setView:), @selector(setTapCount:), @selector(setTimestamp:), @selector(setPhase:), @selector(_setIsFirstTouchForView:), @selector(_setLocationInWindow:resetPrevious:), @selector(_setHidEvent:)};
        for (size_t i = 0; i < sizeof(selectors)/sizeof(selectors[0]); i++) if (![touch respondsToSelector:selectors[i]]) return;
        if (![app respondsToSelector:@selector(_touchesEventForWindow:)]) return;
        UIEvent *event = [app _touchesEventForWindow:window];
        if (!event || ![event respondsToSelector:@selector(_clearTouches)] || ![event respondsToSelector:@selector(_setHIDEvent:)] || ![event respondsToSelector:@selector(_addTouch:forDelayedDelivery:)]) return;
        CFTypeRef began = makeHID(point, YES), ended = makeHID(point, NO);
        if (!began || !ended) { if (began) CFRelease(began); if (ended) CFRelease(ended); return; }
        [touch setWindow:window]; [touch setTapCount:1]; [touch _setLocationInWindow:point resetPrevious:YES];
        [touch setView:target]; [touch setPhase:UITouchPhaseBegan]; [touch _setIsFirstTouchForView:YES];
        [touch setTimestamp:NSProcessInfo.processInfo.systemUptime]; [touch _setHidEvent:began];
        [event _clearTouches]; [event _setHIDEvent:began]; [event _addTouch:touch forDelayedDelivery:NO]; [app sendEvent:event];
        [touch setPhase:UITouchPhaseEnded]; [touch setTimestamp:NSProcessInfo.processInfo.systemUptime]; [touch _setHidEvent:ended];
        [event _clearTouches]; [event _setHIDEvent:ended]; [event _addTouch:touch forDelayedDelivery:NO]; [app sendEvent:event];
        CFRelease(began); CFRelease(ended); result = 0;
    } @catch (__unused NSException *error) { result = 1; } }});
    return result;
}

__attribute__((visibility("default"))) int AQTestTap(double x, double y, const char *expectedClass) { return tapWindow(0, NO, x, y, expectedClass); }
__attribute__((visibility("default"))) int AQTestTapWindow(uint64_t window, double x, double y, const char *expectedClass) { return tapWindow(window, YES, x, y, expectedClass); }

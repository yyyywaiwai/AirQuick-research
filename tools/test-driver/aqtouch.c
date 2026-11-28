// HID event structure based on ioscpy; see ioscpy-LICENSE.
#include <CoreFoundation/CoreFoundation.h>
#include <assert.h>
#include <dlfcn.h>
#include <errno.h>
#include <inttypes.h>
#include <mach/mach_time.h>
#include <math.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

typedef CFTypeRef Event;
typedef CFTypeRef Client;
static Client (*client_create)(CFAllocatorRef);
static CFArrayRef (*copy_services)(Client);
static CFTypeRef (*service_id)(CFTypeRef);
static CFTypeRef (*service_property)(CFTypeRef, CFStringRef);
static Boolean (*service_conforms)(CFTypeRef, uint32_t, uint32_t);
static Event (*hand_create)(CFAllocatorRef, uint64_t, uint32_t, uint32_t, uint32_t, uint32_t, uint32_t, double, double, double, double, double, Boolean, Boolean, uint32_t);
static Event (*finger_create)(CFAllocatorRef, uint64_t, uint32_t, uint32_t, uint32_t, double, double, double, double, double, Boolean, Boolean, uint32_t);
static void (*set_integer)(Event, int, int);
static void (*append)(Event, Event);
static void (*set_sender)(Event, uint64_t);
static void (*dispatch_event)(Client, Event);

static bool coordinate(const char *s, double *v) {
    char *end; errno = 0; *v = strtod(s, &end);
    return s != end && !*end && !errno && isfinite(*v) && *v >= 0 && *v <= 1;
}
static bool sender_id(const char *s, uint64_t *v) {
    if (!*s || *s == '-' || *s == '+' || *s == ' ') return false;
    char *end; errno = 0; *v = strtoull(s, &end, 0);
    return s != end && !*end && !errno && *v != 0;
}
static int load(void) {
    void *lib = dlopen("/System/Library/Frameworks/IOKit.framework/IOKit", RTLD_NOW);
    if (!lib) { fprintf(stderr, "IOKit: %s\n", dlerror()); return 1; }
#define LOAD(var, name) do { *(void **)(&var) = dlsym(lib, name); if (!var) { fprintf(stderr, "Missing %s\n", name); return 1; } } while (0)
    LOAD(client_create, "IOHIDEventSystemClientCreate");
    LOAD(copy_services, "IOHIDEventSystemClientCopyServices");
    LOAD(service_id, "IOHIDServiceClientGetRegistryID");
    LOAD(service_property, "IOHIDServiceClientCopyProperty");
    LOAD(service_conforms, "IOHIDServiceClientConformsTo");
    LOAD(hand_create, "IOHIDEventCreateDigitizerEvent");
    LOAD(finger_create, "IOHIDEventCreateDigitizerFingerEvent");
    LOAD(set_integer, "IOHIDEventSetIntegerValue");
    LOAD(append, "IOHIDEventAppendEvent");
    LOAD(set_sender, "IOHIDEventSetSenderID");
    LOAD(dispatch_event, "IOHIDEventSystemClientDispatchEvent");
#undef LOAD
    return 0;
}
static int list(Client client) {
    CFArrayRef services = copy_services(client);
    if (!services) { fputs("HID services unavailable\n", stderr); return 1; }
    for (CFIndex i = 0; i < CFArrayGetCount(services); ++i) {
        CFTypeRef service = CFArrayGetValueAtIndex(services, i);
        if (!service_conforms(service, 13, 4) && !service_conforms(service, 13, 5)) continue;
        CFTypeRef ident = service_id(service), product = service_property(service, CFSTR("Product"));
        if (ident && CFGetTypeID(ident) == CFNumberGetTypeID()) {
            int64_t id = 0; CFNumberGetValue(ident, kCFNumberSInt64Type, &id);
            char name[256] = "?";
            if (product && CFGetTypeID(product) == CFStringGetTypeID()) CFStringGetCString(product, name, sizeof name, kCFStringEncodingUTF8);
            printf("0x%016" PRIx64 " %s\n", (uint64_t)id, name);
        }
        if (product) CFRelease(product);
    }
    CFRelease(services); return 0;
}
static int send_touch(Client client, double x, double y, uint64_t sender, bool down) {
    uint64_t ts = mach_absolute_time();
    Event parent = hand_create(kCFAllocatorDefault, ts, 3, 0, 0, 3, 0, 0, 0, 0, 0, 0, down, down, 0);
    Event finger = finger_create(kCFAllocatorDefault, ts, 1, 2, 3, x, y, 0, down ? 1 : 0, 0, down, down, 0);
    if (!parent || !finger) { if (parent) CFRelease(parent); if (finger) CFRelease(finger); return 1; }
    set_integer(parent, 0x000b0019, 1);
    set_integer(parent, 0x000b0007, 0x23);
    set_integer(parent, 0x000b0008, down);
    set_integer(parent, 0x000b0009, down);
    append(parent, finger); set_sender(parent, sender); dispatch_event(client, parent);
    CFRelease(finger); CFRelease(parent); return 0;
}
int main(int argc, char **argv) {
    if (argc == 2 && !strcmp(argv[1], "--self-test")) {
        double v; uint64_t id;
        assert(coordinate("0", &v) && coordinate("1", &v) && coordinate("0.5", &v));
        assert(!coordinate("nan", &v) && !coordinate("-0.01", &v) && !coordinate("1.01", &v) && !coordinate("0x", &v));
        assert(sender_id("0x123", &id) && id == 0x123 && !sender_id("0", &id) && !sender_id("-1", &id));
        puts("argument self-test passed"); return 0;
    }
    double x = 0, y = 0; uint64_t sender = 0;
    bool is_list = argc == 2 && !strcmp(argv[1], "--list");
    bool is_tap = argc == 5 && !strcmp(argv[1], "--tap") && coordinate(argv[2], &x) && coordinate(argv[3], &y) && sender_id(argv[4], &sender);
    if (!is_list && !is_tap) { fprintf(stderr, "Usage: aqtouch --list | --tap X Y SENDER_ID | --self-test\nX and Y must be normalized portrait coordinates in [0,1].\n"); return 2; }
    if (load()) return 1;
    Client client = client_create(kCFAllocatorDefault);
    if (!client) { fputs("Cannot open HID client\n", stderr); return 1; }
    if (is_list) { int status = list(client); CFRelease(client); return status; }
    if (send_touch(client, x, y, sender, true)) { CFRelease(client); return 1; }
    usleep(100000);
    int result = send_touch(client, x, y, sender, false);
    CFRelease(client);
    if (result) { fputs("Touch release failed\n", stderr); return result; }
    puts("HID events dispatched; UI effect is not verified.");
    return 0;
}

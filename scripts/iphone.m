// macOS ImageCaptureCore. Read catalog, thumbnails or specific originals only.
#import <ImageCaptureCore/ImageCaptureCore.h>
#import <AppKit/AppKit.h>
#import <sys/stat.h>

static NSString *mode, *year;
static NSURL *dest;
static NSSet *wanted;
static NSMutableArray *queue;
static NSInteger cursor, failures;
static ICCameraDevice *phone;
static BOOL finished;

static void fail(NSString *msg) {
    fprintf(stderr, "%s\n", msg.UTF8String);
    exit(1);
}

static void proceed(void);
static void done(BOOL ok) {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!ok) failures++;
        proceed();
    });
}

static void proceed(void) {
    if (cursor >= queue.count) {
        finished = YES;
        fprintf(stderr, "Processed %ld, failed %ld\n", (long)cursor, (long)failures);
        [phone requestCloseSession];
        return;
    }
    NSArray *pair = queue[cursor++];
    ICCameraFile *file = pair[0];
    NSString *key = pair[1];
    if ([mode isEqual:@"fetch"]) {
        NSString *name = [key stringByAppendingPathExtension:file.name.pathExtension.lowercaseString];
        [file requestDownloadWithOptions:@{ICDownloadsDirectoryURL:dest, ICSaveAsFilename:name}
            completion:^(NSString *saved, NSError *err){ done(!err && saved != nil); }];
    } else {
        NSURL *url = [dest URLByAppendingPathComponent:[key stringByAppendingString:@".jpg"]];
        [file requestThumbnailDataWithOptions:nil completion:^(NSData *data, NSError *err){
            NSBitmapImageRep *im = data ? [NSBitmapImageRep imageRepWithData:data] : nil;
            NSData *jpeg = [im representationUsingType:NSBitmapImageFileTypeJPEG properties:@{}];
            done(!err && [jpeg writeToURL:url options:NSDataWritingWithoutOverwriting error:nil]);
        }];
    }
}

@interface Reader:NSObject<ICDeviceBrowserDelegate,ICCameraDeviceDelegate>
@end
@implementation Reader
- (void)deviceBrowser:(ICDeviceBrowser*)browser didAddDevice:(ICDevice*)d moreComing:(BOOL)more {
    if (![d isKindOfClass:ICCameraDevice.class] || d.usbVendorID!=1452) return;
    if (phone && d != phone) fail(@"Connect only one Apple device.");
    phone=(ICCameraDevice*)d;
    phone.delegate=self;
    [phone requestOpenSession];
}
- (void)deviceBrowser:(ICDeviceBrowser*)b didRemoveDevice:(ICDevice*)d moreGoing:(BOOL)m {}
- (void)didRemoveDevice:(ICDevice*)d {if(!finished) fail(@"Device disconnected.");}
- (void)device:(ICDevice*)d didOpenSessionWithError:(NSError*)e {
    if(e) fprintf(stderr,"Waiting for access. Unlock and trust the Mac if prompted.\n");
}
- (void)device:(ICDevice*)d didCloseSessionWithError:(NSError*)e {
    if(finished)exit(failures?2:0);
}
- (void)cameraDevice:(ICCameraDevice*)d didAddItems:(NSArray*)a {}
- (void)cameraDevice:(ICCameraDevice*)d didRemoveItems:(NSArray*)a {}
- (void)cameraDeviceDidChangeCapability:(ICCameraDevice*)d {}
- (void)cameraDevice:(ICCameraDevice*)d didRenameItems:(NSArray*)a {}
- (void)cameraDevice:(ICCameraDevice*)d didReceivePTPEvent:(NSData*)a {}
- (void)cameraDeviceDidRemoveAccessRestriction:(ICDevice*)d {}
- (void)cameraDeviceDidEnableAccessRestriction:(ICDevice*)d {}
- (void)cameraDevice:(ICCameraDevice*)d didReceiveThumbnail:(CGImageRef)t forItem:(ICCameraItem*)i error:(NSError*)e {}
- (void)cameraDevice:(ICCameraDevice*)d didReceiveMetadata:(NSDictionary*)t forItem:(ICCameraItem*)i error:(NSError*)e {}
- (void)deviceDidBecomeReadyWithCompleteContentCatalog:(ICCameraDevice*)d {
    if (queue || !d.mediaFiles.count || d.accessRestrictedAppleDevice) return;
    NSDateFormatter *fmt=[NSDateFormatter new];
    fmt.locale=[NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
    fmt.dateFormat=@"yyyyMMddHHmmss";
    NSMutableDictionary *byKey=[NSMutableDictionary dictionary];
    for (ICCameraFile *f in d.mediaFiles) {
        if (![@[@"jpg",@"jpeg",@"heic",@"heif",@"png"] containsObject:f.name.pathExtension.lowercaseString]) continue;
        NSDate *date=f.exifCreationDate ?: f.fileCreationDate ?: f.creationDate;
        if (!date) continue;
        NSString *stamp=[fmt stringFromDate:date];
        if (![stamp hasPrefix:year]) continue;
        // Session-independent, path-safe identifier. Refuse ambiguous matches.
        NSString *key=[NSString stringWithFormat:@"%@-%lld-%@",stamp,(long long)f.fileSize,
            [[[f.name dataUsingEncoding:NSUTF8StringEncoding] base64EncodedStringWithOptions:0]
              stringByReplacingOccurrencesOfString:@"/" withString:@"_"]];
        byKey[key]=byKey[key] ? NSNull.null : f;
    }
    queue=[NSMutableArray array];
    for (NSString *key in [byKey.allKeys sortedArrayUsingSelector:@selector(compare:)]) {
        if (byKey[key]==NSNull.null) continue;
        ICCameraFile *f=byKey[key];
        if ([mode isEqual:@"list"]) {
            printf("%s\t%ld\t%ld\t%s\t%s\n",key.UTF8String,(long)f.width,(long)f.height,
                   f.exifCreationDate?"exif":"device", f.name.pathExtension.lowercaseString.UTF8String);
        } else if ([wanted containsObject:key]) [queue addObject:@[f,key]];
    }
    if(wanted && queue.count!=wanted.count) fail(@"Missing or ambiguous selection. List again.");
    fflush(stdout);
    proceed();
}
@end
int main(int argc,const char **argv){ @autoreleasepool {
    umask(0077);
    if(argc!=3 && argc!=5)fail(@"iphone list YEAR | iphone thumbs|fetch YEAR ids.txt NEW_DIR");
    mode=@(argv[1]);year=@(argv[2]);
    if(year.length!=4 || year.integerValue<1900 || year.integerValue>2200)fail(@"Expected year");
    if([mode isEqual:@"list"]){if(argc!=3)fail(@"list takes year only");}
    else {
        if(argc!=5 || ![@[@"thumbs",@"fetch"] containsObject:mode])fail(@"Invalid mode.");
        NSString *ids=[NSString stringWithContentsOfFile:@(argv[3]) encoding:NSUTF8StringEncoding error:nil];
        NSMutableSet *set=[NSMutableSet setWithArray:[ids componentsSeparatedByCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet] ?: @[]];
        [set removeObject:@""];
        if(!set.count || set.count>500)fail(@"Select 1–500 IDs, one per line.");
        wanted=set;
        dest=[NSURL fileURLWithPath:@(argv[4]) isDirectory:YES];
        if(![NSFileManager.defaultManager createDirectoryAtURL:dest withIntermediateDirectories:NO attributes:nil error:nil]) fail(@"Use a new directory.");
    }
    Reader *r=[Reader new]; ICDeviceBrowser *b=[ICDeviceBrowser new];b.delegate=r;[b start];
    NSDate *limit=[NSDate dateWithTimeIntervalSinceNow:45];
    while(!finished && [limit timeIntervalSinceNow]>0){
        [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:.2]];
        if(queue)break;
    }
    limit=[NSDate dateWithTimeIntervalSinceNow:900];
    while(queue && !finished && [limit timeIntervalSinceNow]>0)
        [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:.2]];
    [b stop]; NSLog(@"Reader stopped: %@",r);
    if(!finished)fail(@"Timeout or no media. Check cable, unlock and retry.");
    return failures?2:0;
}}

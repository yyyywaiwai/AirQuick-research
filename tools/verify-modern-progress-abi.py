#!/usr/bin/env python3
"""Compare the built adapter's private undefined symbols with actual release export tries."""
import os
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
build = Path(os.environ.get('AQ_MODERN_PROGRESS_BUILD_DIR', root / '.build/modern-progress'))
evidence = root / 'research/progress-circle/ios18-27'
export_files = {
    '18 DeviceDiscoveryUI': root / '.build/ios18-static/sender-audit/DeviceDiscoveryUI-full.txt',
    '27 DeviceDiscoveryUI': evidence / 'ios27-discovery-extracted-info.txt',
    '18 Sharing': evidence / 'ios18-sharing-extracted-symbols.txt',
    '27 Sharing': root / '.build/ios27-static/27.0-release/sender/Sharing-metadata.txt',
}
exports = {}
for name, path in export_files.items():
    contents = path.read_text()
    marker = contents.index('Dyld Exports')
    exports[name] = set(re.findall(r'(_\$s[A-Za-z0-9_]+)', contents[marker:]))
for version, arch in ((version, arch) for version in ('18', '27') for arch in ('arm64', 'arm64e')):
    output = subprocess.check_output(['xcrun', 'nm', '-u', str(build / ('ios' + version) / arch / 'ModernProgress.o')], text=True)
    used = {s.strip() for s in output.splitlines() if s.strip().startswith(('_$s17DeviceDiscoveryUI', '_$s7Sharing'))}
    assert used, f'no private references in {arch}'
    for name, available in exports.items():
        prefix = '_$s17DeviceDiscoveryUI' if name.endswith('DeviceDiscoveryUI') else '_$s7Sharing'
        missing = sorted(s for s in used if s.startswith(prefix) and s not in available)
        assert not missing, f'{arch} {name} missing: {missing}'
    print(f'ios{version} {arch}: {len(used)} references present in both release export tries')

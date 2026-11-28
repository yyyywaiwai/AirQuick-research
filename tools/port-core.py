from pathlib import Path
p=Path('Sources/AirQuickCore/InboundNearbyConnection.swift')
s=p.read_text().replace('fileInfo.progress?.unpublish()','').replace('progress.publish()','')
s=s.replace('NSWorkspace.shared.open(url)','_ = url')
p.write_text(s)

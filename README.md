# AirQuick-research

English | [日本語](README.ja.md)

Research notes, device validation reports, probes and tooling produced while building AirQuick — the [AirQuick tweak](https://github.com/yyyywaiwai/AirQuickTweak) and [AirQuickApp](https://github.com/yyyywaiwai/AirQuickApp).

The content of each record (facts, results and scope) is kept as it was at the time; only the wording was later polished for readability. The records describe specific builds and devices and are not user documentation. For the products themselves, see the repositories linked above.

## Layout

| Path | Contents |
|---|---|
| `docs/notes/` | undated investigation and design notes |
| `docs/reports/` | device validation and fix records; the `-YYYYMMDD` suffix in the file name is the date |
| `docs/app/` | AirQuickApp validation records and icon assets |
| `docs/monorepo-readme.md` | the README of the former single repository |
| `docs/app/monorepo-app-readme.md` | the former app README |
| `research/probes/` | on-device probes and their results |
| `research/progress-circle/` | progress-UI investigation material |
| `tools/` | test driver, porting and ABI-verification helpers |

See [docs/README.md](docs/README.md) and [research/README.md](research/README.md) for the indexes.

Paths like `.build/...` and `research/evidence/...` in the records refer to local artifacts that are not in the repository.

## License

Original work in AirQuick-research is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0-only)](LICENSE). Third-party code and assets retain their respective licenses.

# MIS overview promo — storyboard v2.1

1920x1080, 30 fps, 106.6 s, 9 scenes. Same dark look and mint accent (#43E0C8)
as v1, but every feature scene is now: a real situation → the pain (2–3 s) →
the MIS answer on a near-real app-screen mock (animated cursor, typing, clicks
with ripples, rows and toasts) → one short outcome caption. Screens are
HTML/CSS/SVG mocks (Filament-style HQ panel, Vault desktop window, terminals);
all data is made up (Head Office / Branch A / Branch B, printer-01, nas-01,
laptop-sam, VPC "beta"). No IP addresses, no real hostnames, no screenshots,
no customer names. Captions burned in, sentence-synced. 0.4 s crossfades. No
music (no local royalty-free track available).

| # | Scene | s | Problem (shown first) | Screen (mock + interaction) | Narration line | Outcome caption |
|---|-------|---|------------------------|------------------------------|----------------|-----------------|
| 1 | hook | 8 | Devices tracked in a spreadsheet, a sticky note, three dead VPN apps, an unanswered "who has the password?" chat | Collage of the four messy artefacts, then the MIS wordmark | "Many offices. Hundreds of devices. And no clear picture of any of it." | — |
| 2 | hq | 12 | "What do we have, where is it, who owns it?" has no quick answer | HQ panel: cursor clicks the search box, types "printer", matching rows stay lit; row click opens the detail drawer (place, network, last seen, owner) and the auto network map draws itself | "This is MIS: one place for everything. Search for a printer, and you see where it is, who owns it, and when it was last seen." | "Know what you have, where it is, and who owns it." |
| 3 | tower | 14 | The office firewall blocks everything inbound — remote offices are blind spots | Pain: padlock + crossed-out inbound arrow on the office box; answer: animated OUTBOUND reverse tunnel Tower→Bastion→HQ with heartbeat rings; HQ "towers" mini-window flips Branch B to red with a "Tower down" toast | "An office firewall blocks everything coming in. So the Tower calls out instead. Nothing opens inbound, and HQ still sees every office, and tells you when one goes dark." | (in narration) |
| 4 | outpost | 12 | Someone plugs in a device nobody knows about | HQ inventory: scan sweep crosses the table; "unknown-switch" row appears flagged "new · not in inventory"; cursor clicks it, picks Place + Owner from a menu; chip turns green; confirmation toast | "Someone plugs in a device nobody knows. Scans find what is really there, and you decide where it belongs." | "Scans find what is there. You decide what belongs." |
| 5 | vault | 14 | A shared login forwarded around in chat, no accountability | Pain: chat bubble crossed out; Vault window: cursor picks a profile, "Signed in with your SSH key" appears, Files browser opens, a file is dragged into the copy queue and finishes; vault-cli terminal shows the same copy | "No shared passwords. Engineers sign in with their own SSH key, grab files, and vault-cli does the same from the terminal." | "No shared passwords. Your own key, every session, on the record." |
| 6 | vpc | 24 | Three people on three networks; ping fails with "request timed out" | a) islands + crossed-out links + failed ping bubble; b) Vault Networks panel: cursor clicks Join on "beta", connecting → connected, name chips (laptop-sam.beta.vpc.mis …), terminal `ping nas-01.beta.vpc.mis` with time=NN ms replies (names only, no IPs); c) zoom out: one big VPC circle, HQ hub, envelope and folder icons travel between members with badges, footnote chip "strict networks OK: UDP → WebSocket → SSH on 443" | "Different places. Different networks. Nothing can reach anything. Join once, and every device is on one private network, reached by name. Ping just works. Files, mail, printers: it behaves like your office network, wherever people are. And it works on strict networks too: UDP, then WebSocket, then SSH on port 443." | "Like one office network, wherever people are." |
| 7 | safe | 8 | Does all this access weaken security? | Five checklist rows, each rule tied to the pain it removes (outbound only: no open doors · your own SSH key: no shared access · signed requests: nothing anonymous · full audit trail: everything on record · scans + drift signal: no mystery devices) | "Safe by design: outbound only, your own key, signed requests, and every action on the record." | — |
| 8 | grew | 7.5 | (context) | Horizontal timeline: Oct HQ + Towers → Nov VPC → 1 Dec Vault Files → mid-Dec Networks panel | "It grew fast: HQ and towers in October, the VPC in November, Files and the Networks panel in December." | — |
| 9 | close | 6 | — | MIS wordmark, "Management Information System", mint tagline pill "One place to see and reach every device." (no URLs anywhere) | "That's MIS, the Management Information System. One network, wherever you are." | — |

Scene 6 is the centrepiece: the "normal LAN" behaviour (mail/files/printers
icons travelling) is explicitly an illustration of ordinary traffic — MIS does
not provide mail.

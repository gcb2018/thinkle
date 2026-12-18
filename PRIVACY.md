# Family privacy

Thinkle runs on the computer that starts it. In family mode this may be another computer in your home. There are no publisher accounts, cloud saves, ads or third-party analytics. Installation, downloading optional models, opening external links and manually checking releases require internet access.

| Information | Purpose | Where it stays |
| --- | --- | --- |
| Island key, linked islands, preferences and last location | Reopen the game | Browser site storage |
| Unsaved changes and temporary PIN session | Retry saves and unlock the current tab | Browser session storage |
| World, avatar and up to 30 previous saves | Play, undo and recovery | Local SQLite database |
| Nickname, avatar, visibility and salted PIN digest | Recognise and protect an island | Local database |
| Active seconds, estimated computer/tablet/phone category and last report time | Playtime and visits | Daily local records |
| Topic, game object, time, exercise and session identifiers, correctness, hints, changed result and error direction | Learning suggestions and reports | Up to 500 recent events per island |
| Supported idea categories and parent review decisions | Ideas inbox | Shared local records |

Pip can send short requests to your own server to classify a supported action. The game keeps no raw conversation history. The report does not store exact answers. The server uses network addresses in memory for access checks and throttling. Developers who explicitly enable playtest capture can save screenshots and notes separately. That tool is excluded from packaged builds.

## Player picker

New players appear on the household picker. Anyone who can reach the game can see shared nicknames, avatars, short island labels and whether a PIN is set. Use a nickname and set a PIN to restrict access. Older islands are listed on previously linked browsers. Parents can share or hide them under Players. Hiding removes a profile from the shared list and keeps existing browser links.

## Controls

In **Parent dashboard → Settings**, turn off recording before play to prevent new playtime and learning records. Save and reload active games. Existing records remain until cleared or expired. New installations default to 30 days. Choose 7, 30 or 90 days. Cleanup runs on startup, hourly and when settings change. Older installations retain their previous 500-event limit until the parent saves a time limit. Playtime reports cover at most 30 days.

In **Players**, export a private copy, clear playtime or delete an island and its associated database records, including revisions. In **Learning records** clear just the learning log. Close game tabs before deletion. A one-way hash of a removed island key prevents old clients recreating the deleted world. Clear site data on each device to remove browser keys and preferences. Make sure other islands can be recovered before doing this. Delete any downloads, backups and developer captures separately.

The dashboard describes actions. Shared islands combine players, idle time is estimated, and an unanswered question does not reveal intent. Use nicknames instead of real names. A game PIN cannot protect against someone who controls the computer or reads the parent key.

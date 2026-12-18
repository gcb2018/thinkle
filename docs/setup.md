# Installation and recovery

## Local computer

Run the desktop launcher or follow the [source instructions](../README.md). Use one installation at a time per database. The game runs at `http://127.0.0.1:5067/`, the language and family introduction at `/welcome`, and the dashboard at `/admin`. The process must keep running while you play.

By default the database is `.thinkle.sqlite` in the user’s home folder. Its sibling file `.thinkle.sqlite.parent` contains a randomly generated parent password. On Windows, open it in Notepad under `%USERPROFILE%`. On macOS press Shift–Command–G in Finder and enter `~`, then use Command–Shift–period to show hidden files. On Unix you can read the key locally with `cat ~/.thinkle.sqlite.parent`. To rotate it, quit Thinkle, move the key to a protected location and restart. A new key is generated. Protect old backups separately.

## Docker

Run from the repository root.

```sh
docker compose up -d --build
docker compose exec thinkle cat /data/thinkle.sqlite.parent
```

Keep the output private. Open [Welcome](http://127.0.0.1:5067/welcome). Compose publishes only on loopback. A named volume stores the database and password. Stop with `docker compose down`. Removing the volume destroys its data. To make a backup while running, use a unique filename each time.

```sh
docker compose exec thinkle node backup.mjs backup /data/family-backup.sqlite
docker compose cp thinkle:/data/family-backup.sqlite ./family-backup.sqlite
```

To restore that volume copy, stop the service with `docker compose stop`, run `docker compose run --rm thinkle node backup.mjs restore /data/family-backup.sqlite`, then `docker compose start`. Keep the backup private and remove obsolete copies.

## Family Wi-Fi

Use the source server on a trusted private network. The desktop launcher and default Compose setup are for one computer. Every allowed network peer can play and create islands. The dashboard also requires the parent key. Do not expose the port to the internet, an untrusted guest network or a public reverse proxy.

For example, replace these values with the server’s own private IPv4 address, trusted subnet, DNS name and a certificate/key pair trusted by participating devices. These commands use a POSIX shell.

```sh
HOST=192.168.1.20 THINKLE_LAN=192.168.1.0/24 \
THINKLE_HOSTNAME=play.home.arpa THINKLE_CERT=/secure/play.crt \
THINKLE_KEY=/secure/play.key npm start
```

Open `https://play.home.arpa:5067/welcome` from the other devices. The certificate must cover that name. DNS and certificate provisioning are outside Thinkle. Allow only the chosen subnet through the firewall. The server checks the TCP peer directly. A private IP change may require updating the configuration. For existing isolated HTTP setups, setting `THINKLE_ALLOW_HTTP=1` instead of supplying the two certificate variables explicitly permits unencrypted traffic. Passwords, PINs and activity are then exposed to network observers. Prefer HTTPS.

Other options include `PORT` (default 5067) and `THINKLE_DB` (absolute file path in an existing writable private directory). Keep the same environment for backups and restores. Never commit data, certificates or passwords.

## Save, recover and update

- Wait for Saved. Close other tabs before switching players, restoring or updating. Use the same browser and address. Browser site data contains island keys. Changing host, protocol or browser creates a different storage area.
- On a new browser, select the same avatar and enter the PIN if prompted. For an older or imported island select Show on picker in Players to make it visible to everyone on the home network. To keep it off the shared list, request a link code instead. Hiding an island preserves access on previously linked browsers. Set a PIN to restrict access. In the game choose Settings → Switch player → Link with code. Codes work once for ten minutes. PINs can be reset by a parent. Players without PINs share access with anyone using their browser profile.
- In Learning records, restore one of up to 30 previous save revisions. In Players, Export downloads the world and recent activity. Import island creates a separate copy of the saved world only. Use Link code to open it. An island without a saved world has nothing to import.
- For a full desktop backup, **quit Thinkle** and copy the database to private storage. Restore only a trusted copy with Thinkle closed. Keep a separate copy of the current file first. The parent key is stored separately.
- From source use `npm run backup -- /private/path/family.sqlite`. Stop the server before running `npm run restore -- /private/path/family.sqlite`. Restore preserves the replaced database next to it with a timestamp. These commands use Node 24.
- For updates, quit, back up and download the latest compatible [GitHub release](https://github.com/gcb2018/thinkle/releases). Replace the Mac app or rerun the Windows installer in its original folder. For source installations check out the release tag, run `npm ci` and restart. Rebuild Docker with `docker compose up -d --build`. Data lives outside the application. No automatic updates or background update checks.

## Optional language model

The dictionary and menus work offline without a model. From source, run `npm run model` while online, then restart. This installs the AI dependencies under `ai/` and downloads pinned [multilingual MiniLM](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) files into `~/.thinkle-models/pip`. The installer verifies the ONNX weights. During play the server uses local files to classify a short request into a fixed set of actions. Set `THINKLE_NO_MODEL=1` to skip loading. The desktop and Docker packages omit the model runtime.

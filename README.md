# Thinkle

**Build an island. Put maths to work.**

How many tiles will fill a swimming pool? Can you grow flowers on exactly half a garden? What happens to the length of the fence when you change its shape?

Thinkle is a free, open-source building game for children and their families. Walk around an island with Pip, build things, make a prediction and test it in the world you just made.

[Download the beta](https://github.com/gcb2018/thinkle/releases) · [Nederlandse handleiding](docs/nl.md) · [Play guide](docs/play.md) · [Host it yourself](docs/setup.md)

![An English-language Thinkle island with a pool, garden, house and Pip suggesting what to build next](docs/island.jpg)

## Start playing

Choose a computer with a recent browser and WebGL 2. A keyboard and mouse or trackpad work best. The desktop launcher includes its own runtime and opens the game in your browser. You can play offline after installation.

| Computer | Download | Start |
| --- | --- | --- |
| Mac with Apple silicon | [Mac disk image](https://github.com/gcb2018/thinkle/releases/download/v1.0.0-beta.2/Thinkle-macOS-arm64.dmg) | Drag Thinkle to Applications, then launch it. |
| Windows x64 | [Windows installer](https://github.com/gcb2018/thinkle/releases/download/v1.0.0-beta.2/Thinkle-Windows-x64.exe) | Run the installer, then open Thinkle from Start. |
| Linux or Intel Mac | [Source and Docker instructions](docs/setup.md) | Run a local server. |

**Beta builds lack verified publisher signatures and Apple notarization.** Your computer may warn or block installation. Download only from this repository, compare the SHA-256 checksums in the release and use the source option if your system blocks the app.

Keep the launcher open while playing. Choose English or Nederlands on the welcome screen. Try typing **a pink house 6 by 4**. Click a clear spot, choose **Place**, then select the house to explore area and perimeter. Wait for the save confirmation before quitting.

## For families

![The player picker with four example animal avatars and a new player button](docs/players.png)

- **One island per child.** Pick a nickname and animal under **New player**. Select the same avatar after clearing browser data or switching devices. Use **Settings → Switch player** to change islands. Everyone on the home network can see shared profiles. Set a PIN under **Players** to protect an island. For islands from the first beta, choose **Show on picker** once.
- **Learn at your own pace.** Choose warm-ups, automatic progression or challenges. Pip suggests activities and children decide when to try them.
- **See how a solution developed.** The parent dashboard separates first attempts, changed answers, hints, skipped activities and problems solved after a mistake. Try asking “What did you change the second time?”
- **Keep control of the data.** No account, ads or cloud analytics. Activity recording is on by default and stays on your installation. Turn it off before play or choose a retention period in parent settings. [Privacy and deletion](PRIVACY.md)

Open [**Parent dashboard**](http://127.0.0.1:5067/admin) from the welcome screen. The launcher can locate the parent key file in your home folder. Open it as plain text and paste its contents into the password field. Keep the file private. Anyone with access to the same operating system account can read it.

## Run from source

Use Node.js 24 and npm. The default installation uses Three.js and Node’s built-in SQLite. The optional local language model is a separate download.

```sh
git clone https://github.com/gcb2018/thinkle.git
cd thinkle
npm ci
npm start
```

Open [the welcome screen](http://127.0.0.1:5067/welcome). Keep using the same address and browser to return to your island. The default server listens only on this computer.

Prefer Docker? Run `docker compose up -d --build` instead. See [installation, family Wi-Fi, backups and updates](docs/setup.md). Keep Thinkle off the public internet.

## Join in

[Contribute a translation, exercise or fix](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Report a security concern privately](SECURITY.md)

Thinkle is licensed under [MIT](LICENSE). See [third-party notices](NOTICE.md) for bundled components.

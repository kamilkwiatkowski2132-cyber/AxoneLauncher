const fs = require("fs");
const https = require("https");
const { exec } = require("child_process");

const VERSION_URL = "https://raw.githubusercontent.com/kamilkwiatkowski2132-cyber/Paczka/main/launcher.json";
const LOCAL_VERSION_FILE = "./launcher_version.txt";

function getJSON(url) {
    return new Promise((resolve, reject) => {
        https.get(url, res => {
            let data = "";
            res.on("data", c => data += c);
            res.on("end", () => resolve(JSON.parse(data)));
        }).on("error", reject);
    });
}

function download(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, res => {
            res.pipe(file);
            file.on("finish", () => file.close(resolve));
        }).on("error", reject);
    });
}

async function checkLauncherUpdate() {
    try {
        const remote = await getJSON(VERSION_URL);
        let local = "0";

        if (fs.existsSync(LOCAL_VERSION_FILE)) {
            local = fs.readFileSync(LOCAL_VERSION_FILE, "utf8");
        }

        if (remote.launcher_version !== local) {
            console.log("Aktualizacja launchera...");

            const newExe = "AxoneLauncher_new.exe";
            await download(remote.download_url, newExe);

            fs.writeFileSync(LOCAL_VERSION_FILE, remote.launcher_version);

            exec(`timeout 2 && move /Y "${newExe}" "AxoneLauncher.exe"`);
            process.exit();
        }
    } catch (e) {
        console.log("Nie można sprawdzić aktualizacji launchera");
    }
}

module.exports = checkLauncherUpdate;
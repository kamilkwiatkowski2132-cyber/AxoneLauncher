const fs = require("fs");
const https = require("https");
const { exec } = require("child_process");

const VERSION_URL = "https://raw.githubusercontent.com/kamilkwiatkowski2132-cyber/Paczka/main/version.json";
const LOCAL_VERSION_FILE = "./client_version.txt";
const ZIP_PATH = "./client.zip";
const INSTALL_DIR = "./minecraft";

function getJSON(url) {
    return new Promise((resolve, reject) => {
        https.get(url, res => {
            let data = "";
            res.on("data", chunk => data += chunk);
            res.on("end", () => resolve(JSON.parse(data)));
        }).on("error", reject);
    });
}

function download(url, dest, win) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);

        https.get(url, response => {
            const total = parseInt(response.headers["content-length"]);
            let downloaded = 0;

            response.on("data", chunk => {
                downloaded += chunk.length;
                let percent = Math.floor((downloaded / total) * 100);
                win.webContents.send("progress", percent);
            });

            response.pipe(file);

            file.on("finish", () => {
                file.close(resolve);
            });
        }).on("error", reject);
    });
}

function unzip(zip, target) {
    return new Promise((resolve, reject) => {
        exec(`powershell -command "Expand-Archive -Force '${zip}' '${target}'"`,
            (err) => err ? reject(err) : resolve()
        );
    });
}

async function runUpdate(win) {
    const remote = await getJSON(VERSION_URL);
    let local = "0";

    if (fs.existsSync(LOCAL_VERSION_FILE)) {
        local = fs.readFileSync(LOCAL_VERSION_FILE, "utf8");
    }

    if (remote.client_version !== local || remote.force_update) {
        win.webContents.send("status", "Pobieranie aktualizacji...");

        await download(remote.download_url, ZIP_PATH, win);
        await unzip(ZIP_PATH, INSTALL_DIR);

        fs.writeFileSync(LOCAL_VERSION_FILE, remote.client_version);
        fs.unlinkSync(ZIP_PATH);

        win.webContents.send("status", "Gotowe!");
    } else {
        win.webContents.send("status", "Launcher aktualny");
    }
}

module.exports = runUpdate;
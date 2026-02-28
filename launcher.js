const { execSync, exec } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");
const https = require("https");

const MC_VERSION = "1.20.1";
const FABRIC_LOADER = "0.15.11";

function getMinecraftDir() {
    return path.join(os.homedir(), "AppData", "Roaming", ".minecraft");
}

function copyRecursive(src, dest) {
    if (!fs.existsSync(src)) return;

    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }

    for (let file of fs.readdirSync(src)) {
        const srcPath = path.join(src, file);
        const destPath = path.join(dest, file);

        if (fs.lstatSync(srcPath).isDirectory()) {
            copyRecursive(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function installClientFiles() {
    const localClient = path.join(__dirname, "minecraft");
    const mcDir = getMinecraftDir();

    console.log("Kopiowanie modów...");
    copyRecursive(localClient, mcDir);
}

function fabricInstalled() {
    const versionsDir = path.join(getMinecraftDir(), "versions");
    if (!fs.existsSync(versionsDir)) return false;

    const versions = fs.readdirSync(versionsDir);
    return versions.some(v => v.includes("fabric"));
}

function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, response => {
            response.pipe(file);
            file.on("finish", () => file.close(resolve));
        }).on("error", reject);
    });
}

async function installFabric() {
    console.log("Instalowanie Fabric...");

    const installerUrl = "https://meta.fabricmc.net/v2/versions/installer";
    const installerPath = path.join(__dirname, "fabric-installer.jar");

    // pobierz najnowszy installer
    const meta = await new Promise((resolve, reject) => {
        https.get(installerUrl, res => {
            let data = "";
            res.on("data", d => data += d);
            res.on("end", () => resolve(JSON.parse(data)));
        }).on("error", reject);
    });

    const url = meta[0].url;
    await downloadFile(url, installerPath);

    // uruchom instalację
    execSync(
        `java -jar "${installerPath}" client -mcversion ${MC_VERSION} -loader ${FABRIC_LOADER} -dir "${getMinecraftDir()}"`,
        { stdio: "inherit" }
    );

    fs.unlinkSync(installerPath);
}

async function launchMinecraft() {
    installClientFiles();

    if (!fabricInstalled()) {
        await installFabric();
    }

    console.log("Uruchamianie Minecraft...");
    exec(`start "" "minecraft://"`); // otwiera oficjalny launcher
}

module.exports = launchMinecraft;
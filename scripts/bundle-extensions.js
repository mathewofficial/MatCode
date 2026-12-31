// Downloads extensions from Open VSX into a built MatCode.
// Usage: node scripts/bundle-extensions.js <resources/app/extensions> <win32-x64|darwin-arm64|darwin-x64>
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const EXTENSIONS = [
	'redhat.java',
	'vscjava.vscode-java-debug',
	'ecmel.vscode-html-css',
	'ritwickdey.LiveServer',
];

// Windows' own tar can unpack zip files; the one from Git cannot.
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar'; // macOS tar is bsdtar, which unpacks zip files

async function get(url) {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`${response.status} for ${url}`);
	}
	return response;
}

async function metadata(id, platform) {
	const api = `https://open-vsx.org/api/${id.replace('.', '/')}`;
	const native = await fetch(`${api}/${platform}/latest`);
	return native.ok ? native.json() : (await get(`${api}/latest`)).json();
}

async function main(target, platform) {
	if (!platform) {
		throw new Error('Missing platform, for example win32-x64');
	}
	if (!fs.existsSync(target)) {
		throw new Error(`No such folder: ${target}`);
	}
	for (const id of EXTENSIONS) {
		const info = await metadata(id, platform);
		const work = fs.mkdtempSync(path.join(os.tmpdir(), 'vsix-'));
		const vsix = path.join(work, 'extension.vsix');
		fs.writeFileSync(vsix, Buffer.from(await (await get(info.files.download)).arrayBuffer()));
		execFileSync(tar, ['-xf', vsix, '-C', work]);
		fs.cpSync(path.join(work, 'extension'), path.join(target, id.toLowerCase()), { recursive: true });
		fs.rmSync(work, { recursive: true, force: true });
		console.log(`Added ${id} ${info.version}`);
	}
}

main(path.resolve(process.argv[2]), process.argv[3]).catch(error => {
	console.error(error);
	process.exit(1);
});

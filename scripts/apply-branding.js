// Turns a checkout of microsoft/vscode (Code - OSS) into MatCode.
// Usage: node scripts/apply-branding.js <path-to-vscode>
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2]);
const brand = path.join(__dirname, '..', 'branding');

const productPath = path.join(root, 'product.json');
const product = JSON.parse(fs.readFileSync(productPath, 'utf8'));

Object.assign(product, {
	nameShort: 'MatCode',
	nameLong: 'MatCode',
	applicationName: 'matcode',
	dataFolderName: '.matcode',
	sharedDataFolderName: '.matcode-shared',
	win32MutexName: 'matcode',
	win32DirName: 'MatCode',
	win32NameVersion: 'MatCode',
	win32RegValueName: 'MatCode',
	win32AppUserModelId: 'MatMatOfficial.MatCode',
	win32ShellNameShort: 'Mat&Code',
	win32TunnelServiceMutex: 'matcode-tunnelservice',
	win32TunnelMutex: 'matcode-tunnel',
	win32x64AppId: '{{5B0E7C1A-3F4D-4E8B-9C21-7A6D2F1E8B40}',
	win32x64UserAppId: '{{A9D24F63-1C7E-4B5A-8E0F-62C3B9D4A715}',
	urlProtocol: 'matcode',
	darwinBundleIdentifier: 'com.matmatofficial.matcode',
	darwinProfileUUID: '7C1E9A52-4B8D-4F36-A0E2-93D5B6C8F147',
	darwinProfilePayloadUUID: '2F6A4D18-9C3B-4E75-B1A9-58E0C7D2F364',
	reportIssueUrl: 'https://github.com/mathewofficial/matcode/issues/new',
	// Microsoft's Marketplace is only for Microsoft products, so use Open VSX.
	extensionsGallery: {
		serviceUrl: 'https://open-vsx.org/vscode/gallery',
		itemUrl: 'https://open-vsx.org/vscode/item',
		resourceUrlTemplate: 'https://open-vsx.org/vscode/unpkg/{publisher}/{name}/{version}/{path}',
		extensionUrlTemplate: 'https://open-vsx.org/vscode/gallery/{publisher}/{name}/latest',
	},
});
fs.writeFileSync(productPath, JSON.stringify(product, null, '\t') + '\n');

function copy(from, to) {
	fs.copyFileSync(path.join(brand, from), path.join(root, to));
}
copy('matcode.ico', 'resources/win32/code.ico');
copy('matcode_150x150.png', 'resources/win32/code_150x150.png');
copy('matcode_70x70.png', 'resources/win32/code_70x70.png');
copy('matcode.icns', 'resources/darwin/code.icns');
copy('matcode.svg', 'src/vs/workbench/browser/media/code-icon.svg');

function replace(file, search, value) {
	const full = path.join(root, file);
	const text = fs.readFileSync(full, 'utf8');
	if (!text.includes(search)) {
		throw new Error(`"${search}" not found in ${file}`);
	}
	fs.writeFileSync(full, text.split(search).join(value));
}
replace('build/gulpfile.vscode.ts', "'CompanyName': 'Microsoft Corporation'", "'CompanyName': 'MatMatOfficial'");
replace('build/win32/code.iss', 'OutputBaseFilename=VSCodeSetup', 'OutputBaseFilename=MatCodeSetup');

// The built-in Copilot extension is not part of MatCode.
fs.rmSync(path.join(root, 'extensions', 'copilot'), { recursive: true, force: true });

// MatCode's own built-in extension: theme, welcome screen and update check.
const extension = path.join(root, 'extensions', 'matcode');
fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
fs.mkdirSync(path.join(extension, 'media'), { recursive: true });
fs.copyFileSync(path.join(__dirname, '..', 'logo.png'), path.join(extension, 'media', 'logo.png'));
fs.writeFileSync(path.join(extension, 'build.json'), JSON.stringify({ build: Number(process.env.GITHUB_RUN_NUMBER || 0) }) + '\n');

replace('src/vs/workbench/services/themes/common/workbenchThemeService.ts', "COLOR_THEME_DARK = 'Dark 2026'", "COLOR_THEME_DARK = 'MatCode Green'");

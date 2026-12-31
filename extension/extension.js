const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

const REPO = 'mathewofficial/MatCode';

function escapeHtml(text) {
	return String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

/** Release tags look like v1.0.7, where 7 is the build number. */
function isNewer(tag, currentBuild) {
	const match = /^v1\.0\.(\d+)$/.exec(tag);
	return !!match && Number(match[1]) > currentBuild;
}

function currentBuild(context) {
	try {
		return JSON.parse(fs.readFileSync(path.join(context.extensionPath, 'build.json'), 'utf8')).build;
	} catch {
		return 0;
	}
}

async function checkForUpdates(context, manual) {
	try {
		const response = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
			headers: { 'User-Agent': 'MatCode', Accept: 'application/vnd.github+json' },
		});
		if (!response.ok) {
			throw new Error(`GitHub answered ${response.status}`);
		}
		const release = await response.json();
		if (isNewer(release.tag_name, currentBuild(context))) {
			const choice = await vscode.window.showInformationMessage(`A new MatCode is available (${release.tag_name}).`, 'Download');
			if (choice) {
				await vscode.env.openExternal(vscode.Uri.parse(`https://github.com/${REPO}/releases/latest`));
			}
		} else if (manual) {
			vscode.window.showInformationMessage('MatCode is up to date.');
		}
	} catch (error) {
		if (manual) {
			vscode.window.showWarningMessage(`Could not check for updates: ${error.message}`);
		}
	}
}

async function recentFolders() {
	try {
		const recent = await vscode.commands.executeCommand('_workbench.getRecentlyOpened');
		return recent.workspaces.map(w => w.folderUri).filter(Boolean).slice(0, 6).map(uri => vscode.Uri.from(uri));
	} catch {
		return [];
	}
}

const ACTIONS = {
	newFile: ['New file', 'workbench.action.files.newUntitledFile'],
	openFolder: ['Open folder', 'workbench.action.files.openFolder'],
	clone: ['Clone from Git', 'git.clone'],
	extensions: ['Extensions', 'workbench.view.extensions'],
};

let panel;

async function showWelcome(context) {
	if (panel) {
		panel.reveal();
		return;
	}
	const media = vscode.Uri.joinPath(context.extensionUri, 'media');
	panel = vscode.window.createWebviewPanel('matcodeWelcome', 'Welcome to MatCode', vscode.ViewColumn.One, {
		enableScripts: true,
		localResourceRoots: [media],
	});
	panel.onDidDispose(() => { panel = undefined; });

	const folders = await recentFolders();
	if (!panel) {
		return;
	}
	panel.webview.onDidReceiveMessage(message => {
		if (Object.hasOwn(ACTIONS, message.action)) {
			vscode.commands.executeCommand(ACTIONS[message.action][1]);
		} else if (folders[message.folder]) {
			vscode.commands.executeCommand('vscode.openFolder', folders[message.folder]);
		}
	});

	const logo = panel.webview.asWebviewUri(vscode.Uri.joinPath(media, 'logo.png'));
	const nonce = require('crypto').randomBytes(16).toString('hex');
	const actions = Object.entries(ACTIONS).map(([key, [label]]) => `<button data-action="${key}">${label}</button>`).join('');
	const projects = folders.map((uri, i) =>
		`<button class="project" data-folder="${i}"><b>${escapeHtml(path.basename(uri.fsPath))}</b><span>${escapeHtml(uri.fsPath)}</span></button>`
	).join('') || '<p>No projects yet. Open a folder to get started.</p>';

	panel.webview.html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${panel.webview.cspSource}; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<style nonce="${nonce}">
	body { max-width: 560px; margin: 48px auto; padding: 0 24px; text-align: center; }
	img { width: 112px; height: 112px; }
	button { font: inherit; border: 0; border-radius: 6px; padding: 8px 14px; margin: 4px; cursor: pointer;
		background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
	button:hover { background: var(--vscode-button-hoverBackground); }
	.project { display: block; width: 100%; text-align: left; }
	.project span { display: block; font-size: 0.85em; opacity: 0.7; }
</style>
</head>
<body>
	<img src="${logo}" alt="MatCode logo">
	<h1>MatCode</h1>
	<div>${actions}</div>
	<h2>Recent projects</h2>
	${projects}
	<script nonce="${nonce}">
		const api = acquireVsCodeApi();
		for (const button of document.querySelectorAll('button')) {
			button.addEventListener('click', () => api.postMessage({ action: button.dataset.action, folder: button.dataset.folder }));
		}
	</script>
</body>
</html>`;
}

function activate(context) {
	context.subscriptions.push(
		vscode.commands.registerCommand('matcode.welcome', () => showWelcome(context)),
		vscode.commands.registerCommand('matcode.checkForUpdates', () => checkForUpdates(context, true)),
	);
	const config = vscode.workspace.getConfiguration('matcode');
	if (config.get('showWelcome') && !vscode.workspace.workspaceFolders && !vscode.window.activeTextEditor) {
		showWelcome(context);
	}
	if (config.get('checkForUpdates')) {
		checkForUpdates(context, false);
	}
}

module.exports = { activate, deactivate() { }, isNewer };

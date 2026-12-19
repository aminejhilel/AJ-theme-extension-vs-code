const vscode = require('vscode');

const MARKETPLACE_REVIEW_URL =
  'https://marketplace.visualstudio.com/items?itemName=AmineJhilel.aj-theme&ssr=false#review-details';
const OPENVSX_URL =
  'https://open-vsx.org/extension/AmineJhilel/aj-theme';
const GITHUB_URL =
  'https://github.com/aminejhilel/AJ-theme-extension-vs-code';

const DISMISSED_KEY = 'ajTheme.ratingPromptDismissed';
const LAST_PROMPT_KEY = 'ajTheme.lastPromptTimestamp';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Open a URL in the user's default browser.
 * @param {string} url
 */
function openExternalUrl(url) {
  vscode.env.openExternal(vscode.Uri.parse(url));
}

/**
 * Show a QuickPick allowing the user to rate AJ-Theme on their preferred platform.
 * @param {vscode.ExtensionContext} context
 */
async function showRatingPicker(context) {
  const selection = await vscode.window.showQuickPick(
    [
      {
        label: '$(star-full) Rate on VS Code Marketplace',
        description: 'Leave a star rating & review on Visual Studio Marketplace',
        url: MARKETPLACE_REVIEW_URL,
      },
      {
        label: '$(globe) Rate on Open VSX Registry',
        description: 'For Cursor, Windsurf, VSCodium, and compatible editors',
        url: OPENVSX_URL,
      },
      {
        label: '$(mark-github) Star or Give Feedback on GitHub',
        description: 'Report issues, request features, or star the repository',
        url: GITHUB_URL,
      },
    ],
    {
      placeHolder: 'Where would you like to rate or review AJ-Theme?',
    }
  );

  if (selection) {
    await context.globalState.update(DISMISSED_KEY, true);
    openExternalUrl(selection.url);
  }
}

/**
 * Prompt the user once (with a 7-day cooldown on "Later") to rate AJ-Theme.
 * @param {vscode.ExtensionContext} context
 */
async function maybePromptForRating(context) {
  if (context.globalState.get(DISMISSED_KEY, false)) {
    return;
  }

  const activeTheme = vscode.workspace
    .getConfiguration('workbench')
    .get('colorTheme', '');
  if (!String(activeTheme).startsWith('AJ-Theme')) {
    return;
  }

  const lastPrompt = context.globalState.get(LAST_PROMPT_KEY, 0);
  if (Date.now() - lastPrompt < COOLDOWN_MS) {
    return;
  }

  await context.globalState.update(LAST_PROMPT_KEY, Date.now());

  const choice = await vscode.window.showInformationMessage(
    'Enjoying AJ-Theme? Your rating helps other developers discover it!',
    '⭐ Rate Extension',
    'Maybe Later',
    "Don't Ask Again"
  );

  if (choice === '⭐ Rate Extension') {
    await showRatingPicker(context);
  } else if (choice === "Don't Ask Again") {
    await context.globalState.update(DISMISSED_KEY, true);
  }
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  const rateCommand = vscode.commands.registerCommand('aj-theme.rate', () =>
    showRatingPicker(context)
  );
  context.subscriptions.push(rateCommand);

  const timer = setTimeout(() => {
    maybePromptForRating(context);
  }, 5000);

  context.subscriptions.push({
    dispose: () => clearTimeout(timer),
  });
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
};

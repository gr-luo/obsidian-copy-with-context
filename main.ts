// ============================================================
//  Copy With Context - Obsidian Plugin
//  Automatically expands wikilinks and embeds when copying
// ============================================================

import {
	Plugin,
	Editor,
	MarkdownView,
	Notice,
	TFile
} from 'obsidian';
import { LinkExpander } from './src/expander';
import { PreviewModal } from './src/modal';

export default class CopyWithContextPlugin extends Plugin {
	private expander: LinkExpander;

	async onload() {
		this.expander = new LinkExpander(this.app);

		// ------------------------------------------------
		//  Command: expand selection and copy
		// ------------------------------------------------
		this.addCommand({
			id: 'expand-selection',
			name: 'Copy with expanded links (selection)',
			editorCheckCallback: (checking: boolean, editor: Editor, view: MarkdownView) => {
				if (checking) {
					return editor.somethingSelected();
				}
				this.expandAndCopy(editor.getSelection(), view.file);
			}
		});

		// ------------------------------------------------
		//  Command: expand entire document and copy
		// ------------------------------------------------
		this.addCommand({
			id: 'expand-document',
			name: 'Copy with expanded links (entire document)',
			callback: () => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!view || !view.file) {
					new Notice('Please open a Markdown file first');
					return;
				}
				const content = view.editor.getValue();
				this.expandAndCopy(content, view.file);
			}
		});

		// ------------------------------------------------
		//  Command: expand selection and copy (silent)
		// ------------------------------------------------
		this.addCommand({
			id: 'expand-selection-silent',
			name: 'Copy with expanded links (selection, silent)',
			editorCheckCallback: (checking: boolean, editor: Editor, view: MarkdownView) => {
				if (checking) {
					return editor.somethingSelected();
				}
				this.expandAndCopySilent(editor.getSelection(), view.file);
			}
		});

		// ------------------------------------------------
		//  Command: expand entire document and copy (silent)
		// ------------------------------------------------
		this.addCommand({
			id: 'expand-document-silent',
			name: 'Copy with expanded links (entire document, silent)',
			callback: () => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!view || !view.file) {
					new Notice('Please open a Markdown file first');
					return;
				}
				const content = view.editor.getValue();
				this.expandAndCopySilent(content, view.file);
			}
		});

		// ------------------------------------------------
		//  Context menu
		// ------------------------------------------------
		this.registerEvent(
			this.app.workspace.on('editor-menu', (menu, editor, view) => {
				// Show only when there is a selection
				if (editor.somethingSelected()) {
					menu.addItem((item) => {
						item
							.setTitle('Copy with expanded links')
							.setIcon('copy')
							.onClick(() => {
								this.expandAndCopy(editor.getSelection(), view.file);
							});
					});
				}
			})
		);

		console.log('Copy With Context plugin loaded');
	}

	// --------------------------------------------------------
	//  Expand and copy (with preview modal)
	// --------------------------------------------------------
	private async expandAndCopy(text: string, file: TFile | null) {
		if (!file) {
			new Notice('Could not get current file');
			return;
		}

		try {
			const expanded = await this.expander.expandText(text, file);
			await navigator.clipboard.writeText(expanded);
			new PreviewModal(this.app, expanded).open();
		} catch (err) {
			console.error('Copy With Context error:', err);
			new Notice('Error expanding links');
		}
	}

	// --------------------------------------------------------
	//  Expand and copy (silent mode)
	// --------------------------------------------------------
	private async expandAndCopySilent(text: string, file: TFile | null) {
		if (!file) {
			new Notice('Could not get current file');
			return;
		}

		try {
			const expanded = await this.expander.expandText(text, file);
			await navigator.clipboard.writeText(expanded);
			new Notice('Copied (with expanded content)');
		} catch (err) {
			console.error('Copy With Context error:', err);
			new Notice('Error expanding links');
		}
	}

	onunload() {
		console.log('Copy With Context plugin unloaded');
	}
}

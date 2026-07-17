// ============================================================
//  Preview modal
//  Displays the expanded Markdown content
// ============================================================

import { App, Modal } from 'obsidian';

export class PreviewModal extends Modal {
	private content: string;

	constructor(app: App, content: string) {
		super(app);
		this.content = content;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.addClass('copy-with-context-modal');

		// Header
		const header = contentEl.createDiv({ cls: 'cwc-header' });
		header.createEl('h2', { text: 'Copied to clipboard' });

		// Preview area
		const preview = contentEl.createDiv({ cls: 'cwc-preview' });
		preview.createEl('pre', { text: this.content });

		// Footer actions
		const footer = contentEl.createDiv({ cls: 'cwc-footer' });

		const closeBtn = footer.createEl('button', { text: 'Close' });
		closeBtn.onclick = () => this.close();

		const copyAgainBtn = footer.createEl('button', { text: 'Copy again' });
		copyAgainBtn.onclick = async () => {
			await navigator.clipboard.writeText(this.content);
			copyAgainBtn.textContent = 'Copied ✓';
			setTimeout(() => {
				copyAgainBtn.textContent = 'Copy again';
			}, 1500);
		};
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

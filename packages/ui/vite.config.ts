import getViteLibConfig from '@repo/typescript-config/vite.config.extend';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { reactCompilerOptions } from './react-compiler.config.js';

export const entries: Record<string, string> = {
	index: 'src/index.ts',
	'alert-dialog/index': 'src/alert-dialog/index.ts',
	'alert-strip/index': 'src/alert-strip/index.ts',
	'autocomplete/index': 'src/autocomplete/index.ts',
	'avatar/index': 'src/avatar/index.ts',
	'badge/index': 'src/badge/index.ts',
	'breadcrumb/index': 'src/breadcrumb/index.ts',
	'button/index': 'src/button/index.ts',
	'button-group/index': 'src/button-group/index.ts',
	'calendar/index': 'src/calendar/index.ts',
	'callout/index': 'src/callout/index.ts',
	'card/index': 'src/card/index.ts',
	'checkbox/index': 'src/checkbox/index.ts',
	'collapse/index': 'src/collapse/index.ts',
	'color-picker/index': 'src/color-picker/index.ts',
	'combobox/index': 'src/combobox/index.ts',
	'command/index': 'src/command/index.ts',
	'date-picker/index': 'src/date-picker/index.ts',
	'dialog/index': 'src/dialog/index.ts',
	'divider/index': 'src/divider/index.ts',
	'drawer/index': 'src/drawer/index.ts',
	'dropdown/index': 'src/dropdown/index.ts',
	'field/index': 'src/field/index.ts',
	'form/index': 'src/form/index.ts',
	'skeleton/index': 'src/skeleton/index.ts',
	'input/index': 'src/input/index.ts',
	'kbd/index': 'src/kbd/index.ts',
	'pagination/index': 'src/pagination/index.ts',
	'pill/index': 'src/pill/index.ts',
	'popover/index': 'src/popover/index.ts',
	'progress/index': 'src/progress/index.ts',
	'radio-cards/index': 'src/radio-cards/index.ts',
	'radio-group/index': 'src/radio-group/index.ts',
	'resizable/index': 'src/resizable/index.ts',
	'select/index': 'src/select/index.ts',
	'slider/index': 'src/slider/index.ts',
	'spinner/index': 'src/spinner/index.ts',
	'steps/index': 'src/steps/index.ts',
	'switch/index': 'src/switch/index.ts',
	'tabs/index': 'src/tabs/index.ts',
	'testing/index': 'src/testing/index.ts',
	'toast/index': 'src/toast/index.ts',
	'toggle-group/index': 'src/toggle-group/index.ts',
	'tooltip/index': 'src/tooltip/index.ts',
	'typography/index': 'src/typography/index.ts',
};

export default defineConfig(
	getViteLibConfig(entries, {
		// Bailouts are only reported on the build, so they stay out of the test output.
		plugins: [react({ compiler: { ...reactCompilerOptions, logDiagnostics: true } })],
	}),
);

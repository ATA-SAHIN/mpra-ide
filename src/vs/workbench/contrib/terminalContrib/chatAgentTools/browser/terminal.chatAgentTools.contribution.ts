/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../../base/common/lifecycle.js';
import { isNumber } from '../../../../../base/common/types.js';
import { localize } from '../../../../../nls.js';
import { MenuId } from '../../../../../platform/actions/common/actions.js';
import { IConfigurationService } from '../../../../../platform/configuration/common/configuration.js';
import { IInstantiationService } from '../../../../../platform/instantiation/common/instantiation.js';
import { TerminalSettingId } from '../../../../../platform/terminal/common/terminal.js';
import { registerWorkbenchContribution2, WorkbenchPhase, type IWorkbenchContribution } from '../../../../common/contributions.js';
import { IViewsService } from '../../../../services/views/common/viewsService.js';
import { ILanguageModelToolsService } from '../../../chat/common/tools/languageModelToolsService.js';
import { registerActiveInstanceAction, sharedWhenClause } from '../../../terminal/browser/terminalActions.js';
import { TerminalContextMenuGroup } from '../../../terminal/browser/terminalMenus.js';
import { TerminalContextKeys } from '../../../terminal/common/terminalContextKey.js';
import { TerminalChatAgentToolsCommandId } from '../common/terminal.chatAgentTools.js';
import { TerminalChatAgentToolsSettingId } from '../common/terminalChatAgentToolsConfiguration.js';
import { AwaitTerminalTool, AwaitTerminalToolData } from './tools/awaitTerminalTool.js';
import { GetTerminalLastCommandTool, GetTerminalLastCommandToolData } from './tools/getTerminalLastCommandTool.js';
import { KillTerminalTool, KillTerminalToolData } from './tools/killTerminalTool.js';
import { GetTerminalOutputTool, GetTerminalOutputToolData } from './tools/getTerminalOutputTool.js';
import { GetTerminalSelectionTool, GetTerminalSelectionToolData } from './tools/getTerminalSelectionTool.js';
import { ConfirmTerminalCommandTool, ConfirmTerminalCommandToolData } from './tools/runInTerminalConfirmationTool.js';
import { RunInTerminalTool, createRunInTerminalToolData } from './tools/runInTerminalTool.js';
import { CreateAndRunTaskTool, CreateAndRunTaskToolData } from './tools/task/createAndRunTaskTool.js';
import { GetTaskOutputTool, GetTaskOutputToolData } from './tools/task/getTaskOutputTool.js';
import { RunTaskTool, RunTaskToolData } from './tools/task/runTaskTool.js';
import { InstantiationType, registerSingleton } from '../../../../../platform/instantiation/common/extensions.js';
import { ITerminalSandboxService, TerminalSandboxService } from '../common/terminalSandboxService.js';

// #region Services

registerSingleton(ITerminalSandboxService, TerminalSandboxService, InstantiationType.Delayed);

// #endregion Services

class ShellIntegrationTimeoutMigrationContribution extends Disposable implements IWorkbenchContribution {
	static readonly ID = 'terminal.shellIntegrationTimeoutMigration';

	constructor(
		@IConfigurationService configurationService: IConfigurationService,
	) {
		super();
		const deprecatedSettingValue = configurationService.getValue<unknown>(TerminalChatAgentToolsSettingId.ShellIntegrationTimeout);
		if (!isNumber(deprecatedSettingValue)) {
			return;
		}
		const newSettingValue = configurationService.getValue<unknown>(TerminalSettingId.ShellIntegrationTimeout);
		if (!isNumber(newSettingValue)) {
			configurationService.updateValue(TerminalSettingId.ShellIntegrationTimeout, deprecatedSettingValue);
		}
	}
}
registerWorkbenchContribution2(ShellIntegrationTimeoutMigrationContribution.ID, ShellIntegrationTimeoutMigrationContribution, WorkbenchPhase.Eventually);

class OutputLocationMigrationContribution extends Disposable implements IWorkbenchContribution {
	static readonly ID = 'terminal.outputLocationMigration';

	constructor(
		@IConfigurationService configurationService: IConfigurationService,
	) {
		super();
		// Migrate legacy 'none' value to 'chat'
		const currentValue = configurationService.getValue<unknown>(TerminalChatAgentToolsSettingId.OutputLocation);
		if (currentValue === 'none') {
			configurationService.updateValue(TerminalChatAgentToolsSettingId.OutputLocation, 'chat');
		}
	}
}
registerWorkbenchContribution2(OutputLocationMigrationContribution.ID, OutputLocationMigrationContribution, WorkbenchPhase.Eventually);

class ChatAgentToolsContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'terminal.chatAgentTools';

	constructor(
		@IInstantiationService instantiationService: IInstantiationService,
		@ILanguageModelToolsService toolsService: ILanguageModelToolsService,
	) {
		super();

		// #region Terminal

		const confirmTerminalCommandTool = instantiationService.createInstance(ConfirmTerminalCommandTool);
		this._register(toolsService.registerTool(ConfirmTerminalCommandToolData, confirmTerminalCommandTool));
		const getTerminalOutputTool = instantiationService.createInstance(GetTerminalOutputTool);
		this._register(toolsService.registerTool(GetTerminalOutputToolData, getTerminalOutputTool));
		this._register(toolsService.executeToolSet.addTool(GetTerminalOutputToolData));

		const awaitTerminalTool = instantiationService.createInstance(AwaitTerminalTool);
		this._register(toolsService.registerTool(AwaitTerminalToolData, awaitTerminalTool));
		this._register(toolsService.executeToolSet.addTool(AwaitTerminalToolData));

		const killTerminalTool = instantiationService.createInstance(KillTerminalTool);
		this._register(toolsService.registerTool(KillTerminalToolData, killTerminalTool));
		this._register(toolsService.executeToolSet.addTool(KillTerminalToolData));

		instantiationService.invokeFunction(createRunInTerminalToolData).then(runInTerminalToolData => {
			const runInTerminalTool = instantiationService.createInstance(RunInTerminalTool);
			this._register(toolsService.registerTool(runInTerminalToolData, runInTerminalTool));
			this._register(toolsService.executeToolSet.addTool(runInTerminalToolData));
		});

		const getTerminalSelectionTool = instantiationService.createInstance(GetTerminalSelectionTool);
		this._register(toolsService.registerTool(GetTerminalSelectionToolData, getTerminalSelectionTool));

		const getTerminalLastCommandTool = instantiationService.createInstance(GetTerminalLastCommandTool);
		this._register(toolsService.registerTool(GetTerminalLastCommandToolData, getTerminalLastCommandTool));

		this._register(toolsService.readToolSet.addTool(GetTerminalSelectionToolData));
		this._register(toolsService.readToolSet.addTool(GetTerminalLastCommandToolData));

		// #endregion

		// #region Tasks

		const runTaskTool = instantiationService.createInstance(RunTaskTool);
		this._register(toolsService.registerTool(RunTaskToolData, runTaskTool));

		const getTaskOutputTool = instantiationService.createInstance(GetTaskOutputTool);
		this._register(toolsService.registerTool(GetTaskOutputToolData, getTaskOutputTool));

		const createAndRunTaskTool = instantiationService.createInstance(CreateAndRunTaskTool);
		this._register(toolsService.registerTool(CreateAndRunTaskToolData, createAndRunTaskTool));
		this._register(toolsService.executeToolSet.addTool(RunTaskToolData));
		this._register(toolsService.executeToolSet.addTool(CreateAndRunTaskToolData));
		this._register(toolsService.readToolSet.addTool(GetTaskOutputToolData));

		// #endregion
	}
}
registerWorkbenchContribution2(ChatAgentToolsContribution.ID, ChatAgentToolsContribution, WorkbenchPhase.AfterRestored);

// #endregion Contributions

// #region Actions

registerActiveInstanceAction({
	id: TerminalChatAgentToolsCommandId.ChatAddTerminalSelection,
	title: localize('addTerminalSelection', 'Add Terminal Selection to Chat'),
	precondition: sharedWhenClause.terminalAvailable,
	menu: {
		id: MenuId.TerminalInstanceContext,
		group: TerminalContextMenuGroup.Chat,
		order: 1,
		when: TerminalContextKeys.textSelected
	},
	run: async (activeInstance, _c, accessor) => {
		console.error('[ORDINARIUS-DEBUG] ★★★ Add Terminal Selection handler CALLED ★★★');
		console.error('[ORDINARIUS-DEBUG] activeInstance type:', activeInstance?.constructor?.name);
		console.error('[ORDINARIUS-DEBUG] activeInstance.selection (raw):', JSON.stringify(activeInstance.selection));
		console.error('[ORDINARIUS-DEBUG] _ordinariusCachedSelection:', JSON.stringify((activeInstance as any)._ordinariusCachedSelection));

		// Also try reading directly from xterm raw
		const xtermRaw = (activeInstance as any).xterm?.raw;
		let xtermSelection: string | undefined;
		if (xtermRaw) {
			try {
				xtermSelection = xtermRaw.hasSelection() ? xtermRaw.getSelection() : undefined;
			} catch (e) {
				console.error('[ORDINARIUS-DEBUG] xterm.raw.getSelection() error:', e);
			}
		}
		console.error('[ORDINARIUS-DEBUG] xtermRaw direct selection:', JSON.stringify(xtermSelection));

		const viewsService = accessor.get(IViewsService);

		// Priority chain: cached > activeInstance.selection > xterm direct
		let selection = (activeInstance as any)._ordinariusCachedSelection
			|| activeInstance.selection
			|| xtermSelection;

		console.error('[ORDINARIUS-DEBUG] Final resolved selection:', selection ? `"${selection.substring(0, 50)}..."` : 'NULL');
		if (!selection) {
			return;
		}

		const pane = await viewsService.openView('workbench.panel.ordinarius.view', true);
		console.error('[ORDINARIUS-DEBUG] openView returned:', pane ? `pane(${pane.constructor?.name})` : 'NULL');
		console.error('[ORDINARIUS-DEBUG] has addTerminalSelection?', pane ? ('addTerminalSelection' in pane) : false);
		if (pane && 'addTerminalSelection' in pane) {
			(pane as any).addTerminalSelection(selection);
			console.error('[ORDINARIUS-DEBUG] ✓ addTerminalSelection called!');
		}
	}
});

// #endregion Actions

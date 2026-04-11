import {
	container,
	type ChatInputCommandSuccessPayload,
	type Command,
	type ContextMenuCommandSuccessPayload,
	type MessageCommandSuccessPayload
} from '@sapphire/framework';
import { cyan } from 'colorette';
import type { APIEmbedField } from 'discord.js';
import type { APIUser, Guild, User } from 'discord.js';

export function logSuccessCommand(payload: ContextMenuCommandSuccessPayload | ChatInputCommandSuccessPayload | MessageCommandSuccessPayload): void {
	let successLoggerData: ReturnType<typeof getSuccessLoggerData>;

	if ('interaction' in payload) {
		successLoggerData = getSuccessLoggerData(payload.interaction.guild, payload.interaction.user, payload.command);
	} else {
		successLoggerData = getSuccessLoggerData(payload.message.guild, payload.message.author, payload.command);
	}

	container.logger.debug(`${successLoggerData.shard} - ${successLoggerData.commandName} ${successLoggerData.author} ${successLoggerData.sentAt}`);
}

export function getSuccessLoggerData(guild: Guild | null, user: User, command: Command) {
	const shard = getShardInfo(guild?.shardId ?? 0);
	const commandName = getCommandInfo(command);
	const author = getAuthorInfo(user);
	const sentAt = getGuildInfo(guild);

	return { shard, commandName, author, sentAt };
}

export function chunkLinesToEmbedFields(
	lines: string[],
	getFieldName: (index: number) => string,
	emptyValue: string = '출력할 내용이 없습니다.'
): APIEmbedField[] {
	const fields: APIEmbedField[] = [];
	let chunk: string[] = [];
	let currentLength = 0;

	const pushChunk = () => {
		if (chunk.length === 0) return;
		fields.push({
			name: getFieldName(fields.length),
			value: chunk.join('\n'),
			inline: false
		});
		chunk = [];
		currentLength = 0;
	};

	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (!line) continue;

		if (line.length > 1024) {
			pushChunk();
			fields.push({
				name: getFieldName(fields.length),
				value: `${line.slice(0, 1021)}...`,
				inline: false
			});
			continue;
		}

		if (currentLength + line.length + (chunk.length > 0 ? 1 : 0) > 1024) {
			pushChunk();
		}

		chunk.push(line);
		currentLength += line.length + (chunk.length > 1 ? 1 : 0);
	}

	pushChunk();

	if (fields.length === 0) {
		fields.push({
			name: getFieldName(0),
			value: emptyValue,
			inline: false
		});
	}

	return fields;
}

function getShardInfo(id: number) {
	return `[${cyan(id.toString())}]`;
}

function getCommandInfo(command: Command) {
	return cyan(command.name);
}

function getAuthorInfo(author: User | APIUser) {
	return `${author.username}[${cyan(author.id)}]`;
}

function getGuildInfo(guild: Guild | null) {
	if (guild === null) return 'Direct Messages';
	return `${guild.name}[${cyan(guild.id)}]`;
}

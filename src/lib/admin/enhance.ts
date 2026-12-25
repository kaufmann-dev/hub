import type { SubmitFunction } from '$app/forms';

type ActionData = Record<string, unknown> | undefined;

/** Action URLs do not carry the open tab, so landing on them would lose it and the scroll position. */
export const stayOnPage: SubmitFunction<ActionData, ActionData> = () => {
	return ({ update }) => update({ navigate: false });
};

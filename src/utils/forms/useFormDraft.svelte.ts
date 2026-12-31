import { untrack } from "svelte";

import {
    getRecoveredForm,
    persistFormDrafts,
    registerFormDraft,
    unregisterFormDraft,
} from "../../stores/formDraftsStore";

/**
 * Keeps the values of a form across a language switch, and optionally across a reload.
 *
 * The form hands over a getter with the values worth keeping. Everything it does not return
 * is left out, which is how sensitive fields — passwords, tax ids — stay out of the storage:
 * they are simply never offered.
 *
 * By default the getter is only read when the language changes, so a form that sits still
 * costs nothing. With `persistOnChange` it is also read whenever those values change, so
 * the draft is kept up to date and survives a plain reload.
 *
 * @param formId Identifier of the form. Forms rendered more than once need their own id.
 * @param getValues Returns the values to keep. Must not return anything sensitive.
 * @param options Set `persistOnChange` for drafts that must also survive a reload.
 */
export function useFormDraft<T extends object>(
    formId: string,
    getValues: () => T,
    options?: { persistOnChange?: boolean },
): {
    /** Values recovered after a language switch or a reload, if there were any. */
    restored: Partial<T> | undefined;
} {
    const restored = getRecoveredForm(formId) as unknown as Partial<T> | undefined;
    const persistOnChange = options?.persistOnChange ?? false;

    registerFormDraft(formId, getValues as () => Record<string, unknown>);

    $effect(() => {
        return () => unregisterFormDraft(formId);
    });

    if (persistOnChange) {
        $effect(() => {
            getValues();
            untrack(() => persistFormDrafts());
        });
    }

    return { restored };
}

/**
 * Puts the recovered values back into a form.
 *
 * The fields the draft does not hold are left as they are, so a draft that only knows part of
 * a form never wipes the rest of it.
 *
 * @param state The state of the form.
 * @param restored The values recovered after a language switch.
 * @param fields The fields to restore. All of them when it is not given.
 */
export function restoreFields<T extends object>(
    state: T,
    restored: Partial<T> | undefined,
    fields?: readonly (keyof T)[],
): void {
    if (!restored) return;

    for (const [key, value] of Object.entries(restored)) {
        if (value === undefined) continue;
        if (fields && !fields.includes(key as keyof T)) continue;

        (state as Record<string, unknown>)[key] = value;
    }
}

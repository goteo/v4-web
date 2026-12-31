<script lang="ts">
    import { t } from "../../../i18n/store";
    import CategoryOption from "../tags/Category.svelte";

    import type { Category, Theme } from "../../../openapi/client";

    let {
        options,
        selected = $bindable([]),
        selectedIds = $bindable([]),
        max,
        onChange,
        error = undefined,
    }: {
        options: Category[] | Theme[];
        selected?: Category[] | Theme[];
        selectedIds?: (number | string)[];
        max?: number;
        onChange?: (selected: Category[] | Theme[], option: Category | Theme) => void;
        error?: string;
    } = $props();

    function isSelected(option: Category | Theme): boolean {
        return selectedIds.includes(option.id!);
    }

    function handleClick(option: Category | Theme): void {
        if (isSelected(option)) {
            selectedIds = selectedIds.filter((id) => id !== option.id);
        } else if (max !== undefined && selectedIds.length >= max) {
            const kept = max > 1 ? selectedIds.slice(-(max - 1)) : [];
            selectedIds = [...kept, option.id!];
        } else {
            selectedIds = selectedIds.concat(option.id!);
        }

        selected = options.filter((option) => selectedIds.includes(option.id!));

        onChange?.(selected, option);
    }
</script>

<div>
    {#if options.length === 0}
        <p class="text-content">{$t("common.noOptions")}</p>
    {:else}
        <fieldset
            class="m-0 flex flex-wrap gap-4 border-0 p-0"
            aria-describedby={error ? "category-error" : undefined}
        >
            {#each options as option}
                <CategoryOption
                    type={isSelected(option) ? "active" : "default"}
                    onclick={() => handleClick(option)}
                >
                    {option.name}
                </CategoryOption>
            {/each}
        </fieldset>
    {/if}
    {#if error}
        <p id="category-error" class="mt-2 ml-4 text-xs text-red-600" role="alert">
            {error}
        </p>
    {/if}
</div>

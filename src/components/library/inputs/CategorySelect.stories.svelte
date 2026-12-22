<script module>
    import { defineMeta } from "@storybook/addon-svelte-csf";
    import { expect, userEvent, waitFor } from "storybook/test";

    import CategorySelect from "./CategorySelect.svelte";

    const { Story } = defineMeta({
        component: CategorySelect,
        title: "Library/CategorySelect",
        tags: ["autodocs"],
        args: {
            options: [
                { id: 1, name: "Technology" },
                { id: 2, name: "Design" },
                { id: 3, name: "Marketing" },
                { id: 4, name: "Finance" },
                { id: 5, name: "Health" },
            ],
        },
    });
</script>

<Story name="Default" />

<Story name="WithPreselected" args={{ selectedIds: [1, 3] }} />

<Story name="WithMax" args={{ max: 2 }} />

<Story
    name="ReplacesOldestWhenMaxReached"
    args={{ max: 2, selectedIds: [1, 2] }}
    play={async ({ canvasElement }) => {
        const buttons = () => [...canvasElement.querySelectorAll("fieldset button")];
        const active = () =>
            buttons()
                .filter((button) => button.classList.contains("bg-secondary"))
                .map((button) => button.textContent);

        await waitFor(() => expect(buttons().length).toBe(5));
        expect(active()).toEqual(["Technology", "Design"]);
        expect(buttons().some((button) => button.disabled)).toBe(false);

        await userEvent.click(buttons()[2]);
        await waitFor(() => expect(active()).toEqual(["Design", "Marketing"]));
    }}
/>

<Story name="WithError" args={{ error: "Select at least one category" }} />

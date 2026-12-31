<script module lang="ts">
    import { defineMeta } from "@storybook/addon-svelte-csf";
    import { expect, userEvent, waitFor } from "storybook/test";

    import DateInput from "./DateInput.svelte";

    const { Story } = defineMeta({
        component: DateInput,
        title: "Library/DateInput",
        tags: ["autodocs"],
        args: {
            value: new Date("2024-03-15"),
        },
        argTypes: {
            disabled: { control: "boolean" },
            required: { control: "boolean" },
        },
    });
</script>

<Story name="Default" />

<Story name="WithLabel" args={{ labelText: "Start date" }} />

<Story
    name="WithHelperText"
    args={{ labelText: "Start date", helperText: "Select a date in the future" }}
/>

<Story name="WithError" args={{ labelText: "Start date", error: "Date is required" }} />

<Story name="Disabled" args={{ labelText: "Start date", disabled: true }} />

<Story
    name="WithMinMax"
    args={{
        labelText: "Event date",
        min: new Date("2024-01-01"),
        max: new Date("2024-12-31"),
    }}
/>

<!-- January and December both render 35 cells, so going back only changes the text of the days. -->
<Story
    name="KeepsLimitsAcrossMonths"
    args={{ value: new Date(2026, 11, 30), min: new Date(2026, 11, 30) }}
    play={async ({ canvasElement }) => {
        const blockedDays = () =>
            [...canvasElement.querySelectorAll(".day:disabled")].map((day) =>
                Number(day.textContent),
            );
        const december = [30, ...Array.from({ length: 29 }, (_, i) => i + 1)];
        const click = (label: string) =>
            userEvent.click(canvasElement.querySelector(`[aria-label="${label}"]`)!);

        await userEvent.click(canvasElement.querySelector('[aria-haspopup="dialog"]')!);
        await waitFor(() => expect(blockedDays()).toEqual(december));

        await click("Next month");
        await waitFor(() => expect(blockedDays()).toEqual([28, 29]));
        await click("Next month");
        await waitFor(() => expect(blockedDays()).toEqual([]));

        await click("Previous month");
        await waitFor(() => expect(blockedDays()).toEqual([28, 29]));
        await click("Previous month");
        await waitFor(() => expect(blockedDays()).toEqual(december));
    }}
/>
